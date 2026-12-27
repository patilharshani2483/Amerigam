import { like } from '../utils/like';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { COMMUNITY_TOPICS, NOTIFICATION_TYPES } from '../constants/enums';
import { me } from '../middleware/auth';
import { fileUrl } from '../middleware/upload';
import { ApiError } from '../utils/ApiError';
import { slugify } from '../utils/codes';
import { created, ok } from '../utils/response';
import { cursorArgs, pageQuery, paginate } from '../utils/pagination';
import { parse } from '../utils/validate';
import { createCommentSchema, createCommunitySchema, inviteSchema } from '../validators/content.validators';
import { commentInclude, serializeComment } from '../services/serializers';
import { addBoardComment } from '../services/social.service';
import { notify } from '../services/notification.service';
import { award } from '../services/achievement.service';

const listQuery = z.object({
  q: z.string().trim().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

function communityInclude(viewerId?: string) {
  return {
    _count: { select: { members: true, comments: true } },
    members: { where: { userId: viewerId ?? '__nobody__' }, select: { role: true } },
    invites: { where: { userId: viewerId ?? '__nobody__' }, select: { id: true } },
    owner: { select: { username: true, displayName: true } },
  } as const;
}

type Row = {
  members: { role: string }[];
  invites: { id: string }[];
  _count: { members: number; comments: number };
} & Record<string, unknown>;

function serialize({ members, invites, _count, ...c }: Row) {
  const membership = members[0]?.role ?? null;
  // boards are invite-only: 'invited' tells the viewer they may join
  return { ...c, memberCount: _count.members, commentCount: _count.comments, membership, invited: !membership && invites.length > 0 };
}

/** Saves a pending invitation for each username (skipping members and the inviter) and notifies them. */
async function inviteUsers(community: { id: string; slug: string; name: string }, inviter: { id: string; username: string }, usernames: string[]) {
  const people = await prisma.user.findMany({
    where: {
      username: { in: usernames.map((u) => u.replace(/^@/, '')) },
      isSystem: false,
      id: { not: inviter.id },
      memberships: { none: { communityId: community.id } },
    },
    select: { id: true },
  });
  for (const p of people) {
    await prisma.communityInvite.upsert({
      where: { communityId_userId: { communityId: community.id, userId: p.id } },
      update: {},
      create: { communityId: community.id, userId: p.id, invitedById: inviter.id },
    });
    await notify(p.id, {
      type: NOTIFICATION_TYPES.INVITE,
      message: `@${inviter.username} invited you to the “${community.name}” board`,
      link: `/discussion/${community.slug}`,
      actorId: inviter.id,
    });
  }
  return people.length;
}

export async function topics(_req: Request, res: Response) {
  ok(res, COMMUNITY_TOPICS);
}

export async function list(req: Request, res: Response) {
  const { q, limit } = parse(listQuery, req.query);
  const rows = await prisma.community.findMany({
    where: q ? { OR: [{ name: like(q) }, { topic: like(q) }, { description: like(q) }] } : undefined,
    include: communityInclude(req.user?.id),
    orderBy: [{ featured: 'desc' }, { members: { _count: 'desc' } }, { createdAt: 'desc' }],
    take: limit,
  });
  ok(res, rows.map((r) => serialize(r as unknown as Row)));
}

export async function detail(req: Request, res: Response) {
  const row = await prisma.community.findUnique({ where: { slug: String(req.params.slug) }, include: communityInclude(req.user?.id) });
  if (!row) throw ApiError.notFound('Board');
  ok(res, serialize(row as unknown as Row));
}

export async function create(req: Request, res: Response) {
  const user = me(req);
  const input = parse(createCommunitySchema, req.body);
  const base = slugify(input.name) || 'board';
  let slug = base;
  for (let i = 2; await prisma.community.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;

  const community = await prisma.community.create({
    data: {
      slug,
      name: input.name,
      topic: input.topic,
      description: input.description,
      iconUrl: fileUrl(req.file) ?? null,
      ownerId: user.id,
      members: { create: [{ userId: user.id, role: 'OWNER' }] },
    },
    include: communityInclude(user.id),
  });
  if (input.invite.length) await inviteUsers(community, user, input.invite);
  created(res, serialize(community as unknown as Row));
}

export async function join(req: Request, res: Response) {
  const userId = me(req).id;
  const community = await prisma.community.findUnique({ where: { slug: String(req.params.slug) } });
  if (!community) throw ApiError.notFound('Board');
  const already = await prisma.communityMember.findUnique({ where: { userId_communityId: { userId, communityId: community.id } } });
  if (!already) {
    // invite-only: joining needs a pending invitation, which is used up here
    const invite = await prisma.communityInvite.findUnique({ where: { communityId_userId: { communityId: community.id, userId } } });
    if (!invite) throw new ApiError(403, 'INVITE_REQUIRED', 'This board is invite-only. Ask a member to invite you.');
    await prisma.$transaction([
      prisma.communityMember.create({ data: { userId, communityId: community.id } }),
      prisma.communityInvite.delete({ where: { id: invite.id } }),
    ]);
  }
  const members = await prisma.communityMember.count({ where: { communityId: community.id } });
  if (members >= 5) await award(community.ownerId, 'founder');
  ok(res, { membership: 'MEMBER', memberCount: members });
}

/** Members invite people to their board. */
export async function invite(req: Request, res: Response) {
  const user = me(req);
  const { invite: usernames } = parse(inviteSchema, req.body);
  const community = await prisma.community.findUnique({ where: { slug: String(req.params.slug) } });
  if (!community) throw ApiError.notFound('Board');
  const member = await prisma.communityMember.findUnique({ where: { userId_communityId: { userId: user.id, communityId: community.id } } });
  if (!member) throw ApiError.forbidden('Only members can invite people to this board');
  ok(res, { invited: await inviteUsers(community, user, usernames) });
}

export async function leave(req: Request, res: Response) {
  const userId = me(req).id;
  const community = await prisma.community.findUnique({ where: { slug: String(req.params.slug) } });
  if (!community) throw ApiError.notFound('Board');
  if (community.ownerId === userId) throw ApiError.badRequest('Owners cannot leave their own board');
  await prisma.communityMember.deleteMany({ where: { userId, communityId: community.id } });
  const members = await prisma.communityMember.count({ where: { communityId: community.id } });
  ok(res, { membership: null, memberCount: members });
}

export async function listComments(req: Request, res: Response) {
  const { cursor, limit } = parse(pageQuery, req.query);
  const community = await prisma.community.findUnique({ where: { slug: String(req.params.slug) }, select: { id: true } });
  if (!community) throw ApiError.notFound('Board');
  const rows = await prisma.comment.findMany({
    where: { communityId: community.id },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: commentInclude(req.user?.id),
    ...cursorArgs(cursor, limit),
  });
  const page = paginate(rows, limit);
  ok(res, page.items.map(serializeComment), { nextCursor: page.nextCursor });
}

/** Anyone signed in can talk on a board; posting auto-joins them (the "+" connection). */
export async function addComment(req: Request, res: Response) {
  const input = parse(createCommentSchema, req.body);
  created(res, await addBoardComment(me(req), String(req.params.slug), input, fileUrl(req.file) ?? null));
}
