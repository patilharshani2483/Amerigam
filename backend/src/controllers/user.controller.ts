import { like } from '../utils/like';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { NOTIFICATION_TYPES } from '../constants/enums';
import { me } from '../middleware/auth';
import { fileUrl } from '../middleware/upload';
import { ApiError } from '../utils/ApiError';
import { created, ok } from '../utils/response';
import { cursorArgs, pageQuery, paginate } from '../utils/pagination';
import { parse } from '../utils/validate';
import { memorySchema, updateProfileSchema } from '../validators/content.validators';
import { postInclude, publicUserSelect, serializePost } from '../services/serializers';
import { rankOf, userStats } from '../services/stats.service';
import { defaultAvatarFor, isDefaultAvatar, normaliseGender, storedGender, DEFAULT_AVATAR_DIR } from '../services/avatar.service';
import { notify } from '../services/notification.service';
import { award } from '../services/achievement.service';
import { sessionUserSelect } from '../services/auth.service';

async function findUser(username: string) {
  const user = await prisma.user.findUnique({ where: { username: username.toLowerCase() } });
  if (!user) throw ApiError.notFound('User');
  return user;
}

export async function profile(req: Request, res: Response) {
  const user = await findUser(String(req.params.username));
  const viewerId = req.user?.id;
  const [stats, follow] = await Promise.all([
    userStats(user.id),
    viewerId ? prisma.follow.findUnique({ where: { followerId_followingId: { followerId: viewerId, followingId: user.id } } }) : null,
  ]);
  ok(res, {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    heroUrl: user.heroUrl,
    bio: user.bio,
    about: user.about,
    verified: user.verified,
    isOrganization: user.isOrganization,
    role: user.role,
    isSystem: user.isSystem,
    createdAt: user.createdAt,
    stats,
    isMe: viewerId === user.id,
    isFollowing: !!follow,
  });
}

export async function updateMe(req: Request, res: Response) {
  const { gender: genderInput, resetAvatar, defaultAvatar, ...input } = parse(updateProfileSchema, req.body);
  const files = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
  const current = await prisma.user.findUniqueOrThrow({ where: { id: me(req).id }, select: { username: true, gender: true, avatarUrl: true } });
  const gender = genderInput === undefined ? normaliseGender(current.gender) : normaliseGender(genderInput);
  // an uploaded photo always wins; otherwise keep the default avatar in step with the chosen gender
  let avatarUrl: string | null | undefined;
  if (files.avatar?.[0]) avatarUrl = fileUrl(files.avatar[0]);
  else if (defaultAvatar) avatarUrl = `${DEFAULT_AVATAR_DIR}/${defaultAvatar}.svg`; // the person's own pick
  else if (resetAvatar || (genderInput !== undefined && isDefaultAvatar(current.avatarUrl))) avatarUrl = defaultAvatarFor(gender, current.username);
  const user = await prisma.user.update({
    where: { id: me(req).id },
    data: {
      ...input,
      ...(genderInput !== undefined ? { gender: storedGender(genderInput) } : {}),
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      ...(files.hero?.[0] ? { heroUrl: fileUrl(files.hero[0]) } : {}),
    },
    select: sessionUserSelect,
  });
  ok(res, { user });
}

export async function toggleFollow(req: Request, res: Response) {
  const viewer = me(req);
  const target = await findUser(String(req.params.username));
  if (target.id === viewer.id) throw ApiError.badRequest('You cannot follow yourself');
  const key = { followerId_followingId: { followerId: viewer.id, followingId: target.id } };
  const existing = await prisma.follow.findUnique({ where: key });
  if (existing) await prisma.follow.delete({ where: key });
  else {
    await prisma.follow.create({ data: { followerId: viewer.id, followingId: target.id } });
    await notify(target.id, { type: NOTIFICATION_TYPES.FOLLOW, message: `@${viewer.username} connected with you`, link: `/u/${viewer.username}`, actorId: viewer.id });
  }
  const followers = await prisma.follow.count({ where: { followingId: target.id } });
  ok(res, { following: !existing, followers });
}

export async function posts(req: Request, res: Response) {
  const user = await findUser(String(req.params.username));
  const { cursor, limit } = parse(pageQuery, req.query);
  const rows = await prisma.post.findMany({
    where: { authorId: user.id },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: postInclude(req.user?.id),
    ...cursorArgs(cursor, limit),
  });
  const page = paginate(rows, limit);
  ok(res, page.items.map((p) => serializePost(p, req.user?.id)), { nextCursor: page.nextCursor });
}

/** "Photos" tab: every image the user has posted. */
export async function photos(req: Request, res: Response) {
  const user = await findUser(String(req.params.username));
  const rows = await prisma.post.findMany({
    where: { authorId: user.id, imageUrl: { not: null } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, imageUrl: true, content: true, createdAt: true },
    take: 60,
  });
  ok(res, rows);
}

export async function memories(req: Request, res: Response) {
  const user = await findUser(String(req.params.username));
  const isOwner = req.user?.id === user.id;
  const rows = await prisma.memory.findMany({
    where: { userId: user.id, ...(isOwner ? {} : { isPrivate: false }) },
    orderBy: { createdAt: 'desc' },
    take: 60,
  });
  ok(res, rows);
}

export async function addMemory(req: Request, res: Response) {
  if (!req.file) throw new ApiError(422, 'VALIDATION_ERROR', 'Choose a photo for this memory');
  const input = parse(memorySchema, req.body);
  const memory = await prisma.memory.create({ data: { ...input, imageUrl: fileUrl(req.file)!, userId: me(req).id } });
  created(res, memory);
}

export async function removeMemory(req: Request, res: Response) {
  const memory = await prisma.memory.findUnique({ where: { id: String(req.params.id) } });
  if (!memory) throw ApiError.notFound('Memory');
  if (memory.userId !== me(req).id) throw ApiError.forbidden();
  await prisma.memory.delete({ where: { id: memory.id } });
  ok(res, { deleted: true });
}

export async function achievements(req: Request, res: Response) {
  const user = await findUser(String(req.params.username));
  const [all, earned] = await Promise.all([
    prisma.achievement.findMany({ orderBy: [{ rarity: 'desc' }, { name: 'asc' }] }),
    prisma.userAchievement.findMany({ where: { userId: user.id } }),
  ]);
  const earnedAt = new Map(earned.map((e) => [e.achievementId, e.earnedAt]));
  ok(
    res,
    all.map((a) => ({ ...a, earned: earnedAt.has(a.id), earnedAt: earnedAt.get(a.id) ?? null })),
  );
}

export async function communities(req: Request, res: Response) {
  const user = await findUser(String(req.params.username));
  const rows = await prisma.communityMember.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: 'desc' },
    include: { community: { include: { _count: { select: { members: true } } } } },
  });
  ok(
    res,
    rows.map(({ community: { _count, ...c }, role }) => ({ ...c, memberCount: _count.members, role })),
  );
}

/** People to share with: those you follow, then recent correspondents. */
export async function contacts(req: Request, res: Response) {
  const userId = me(req).id;
  const q = z.string().trim().max(40).default('').parse(req.query.q ?? '');
  if (q) {
    const users = await prisma.user.findMany({
      where: {
        id: { not: userId },
        isSystem: false,
        OR: [{ username: like(q) }, { displayName: like(q) }],
      },
      select: publicUserSelect,
      take: 10,
    });
    return ok(res, users);
  }
  const following = await prisma.follow.findMany({
    where: { followerId: userId },
    include: { following: { select: publicUserSelect } },
    orderBy: { createdAt: 'desc' },
    take: 8,
  });
  ok(res, following.map((f) => f.following));
}

export async function ranking(req: Request, res: Response) {
  const limit = z.coerce.number().int().min(3).max(100).default(50).parse(req.query.limit ?? 50);
  const users = await prisma.user.findMany({
    where: { isSystem: false },
    orderBy: [{ respectCount: 'desc' }, { points: 'desc' }, { createdAt: 'asc' }],
    select: { ...publicUserSelect, heroUrl: true, respectCount: true, points: true },
    take: limit,
  });
  let mine = null;
  if (req.user) {
    const u = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (u && !u.isSystem) {
      const rank = await rankOf(u);
      mine = { rank, user: { id: u.id, username: u.username, displayName: u.displayName, avatarUrl: u.avatarUrl }, respectCount: u.respectCount, points: u.points };
      if (rank <= 3) await award(u.id, 'pole-position');
    }
  }
  ok(res, { items: users.map((u, i) => ({ rank: i + 1, ...u })), me: mine });
}

export async function wallet(req: Request, res: Response) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me(req).id }, select: { credits: true, points: true } });
  ok(res, user);
}

export async function savedItems(req: Request, res: Response) {
  const userId = me(req).id;
  const [posts, competitions, headlines] = await Promise.all([
    prisma.savedPost.findMany({ where: { userId }, include: { post: { include: postInclude(userId) } }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.savedCompetition.findMany({ where: { userId }, include: { competition: true }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.savedHeadline.findMany({ where: { userId }, include: { headline: true }, orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);
  ok(res, {
    posts: posts.map((s) => serializePost(s.post, userId)),
    competitions: competitions.map((s) => s.competition),
    headlines: headlines.map((s) => s.headline),
  });
}

// ── Notifications ───────────────────────────────────────────────────────
export async function notifications(req: Request, res: Response) {
  const userId = me(req).id;
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { actor: { select: publicUserSelect } },
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  ok(res, { items, unread });
}

export async function readNotifications(req: Request, res: Response) {
  await prisma.notification.updateMany({ where: { userId: me(req).id, readAt: null }, data: { readAt: new Date() } });
  ok(res, { unread: 0 });
}
