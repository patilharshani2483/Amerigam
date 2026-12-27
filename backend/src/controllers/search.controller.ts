import { like } from '../utils/like';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { me } from '../middleware/auth';
import { ok } from '../utils/response';
import { parse } from '../utils/validate';
import { searchSchema } from '../validators/content.validators';
import { postInclude, publicUserSelect, serializeCompetition, serializePost } from '../services/serializers';

async function people(q: string, take: number) {
  q = q.replace(/^@/, ''); // "@max" searches people by username
  const users = await prisma.user.findMany({
    where: {
      isSystem: false,
      ...(q ? { OR: [{ username: like(q) }, { displayName: like(q) }] } : {}),
    },
    select: { ...publicUserSelect, respectCount: true, points: true, _count: { select: { posts: true } } },
    orderBy: [{ verified: 'desc' }, { respectCount: 'desc' }],
    take,
  });
  return users.map(({ _count, ...u }) => ({ ...u, postCount: _count.posts }));
}

/** Search across people, posts, boards and competitions. Records recent searches for signed-in users. */
export async function search(req: Request, res: Response) {
  const { q, type, limit } = parse(searchSchema, req.query);
  const viewer = req.user?.id;
  const want = (t: string) => type === 'all' || type === t;

  const [users, posts, competitions, communities] = await Promise.all([
    want('person') ? people(q, type === 'all' ? 6 : limit) : [],
    want('post')
      ? prisma.post.findMany({
          where: q ? { content: like(q) } : { imageUrl: { not: null } },
          include: postInclude(viewer),
          orderBy: { createdAt: 'desc' },
          take: limit,
        })
      : [],
    want('competition')
      ? prisma.competition.findMany({
          where: q ? { OR: [{ title: like(q) }, { category: like(q) }, { tags: like(q) }] } : undefined,
          include: { _count: { select: { participations: true, tickets: true } } },
          orderBy: { startsAt: 'asc' },
          take: type === 'all' ? 4 : limit,
        })
      : [],
    want('community')
      ? prisma.community.findMany({
          where: q ? { OR: [{ name: like(q) }, { topic: like(q) }] } : undefined,
          include: { _count: { select: { members: true } } },
          take: type === 'all' ? 6 : limit,
        })
      : [],
  ]);

  if (viewer && q.length >= 2) {
    await prisma.searchHistory.upsert({
      where: { userId_query: { userId: viewer, query: q.toLowerCase() } },
      update: { createdAt: new Date() },
      create: { userId: viewer, query: q.toLowerCase() },
    });
  }

  ok(res, {
    users,
    posts: posts.map((p) => serializePost(p, viewer)),
    competitions: competitions.map(({ _count, ...c }) => ({ ...serializeCompetition(c), participantCount: _count.participations, ticketCount: _count.tickets })),
    communities: communities.map(({ _count, ...c }) => ({ ...c, memberCount: _count.members })),
  });
}

/** Search Home: a discovery mosaic of people and image posts. */
export async function discover(req: Request, res: Response) {
  const [users, posts] = await Promise.all([
    people('', 8),
    prisma.post.findMany({
      where: { imageUrl: { not: null } },
      include: postInclude(req.user?.id),
      orderBy: [{ respects: { _count: 'desc' } }, { createdAt: 'desc' }],
      take: 24,
    }),
  ]);
  ok(res, { users, posts: posts.map((p) => serializePost(p, req.user?.id)) });
}

export async function suggestions(req: Request, res: Response) {
  const q = z.string().trim().min(1).max(40).safeParse(req.query.q);
  if (!q.success) return ok(res, []);
  const term = q.data.replace(/^@/, '');
  if (!term) return ok(res, []);
  const [users, comps, boards] = await Promise.all([
    prisma.user.findMany({
      where: { isSystem: false, OR: [{ username: { startsWith: term.toLowerCase() } }, { displayName: { startsWith: term } }] },
      select: { username: true, displayName: true, avatarUrl: true, verified: true, isOrganization: true },
      take: 6,
    }),
    prisma.competition.findMany({ where: { title: like(term) }, select: { title: true, slug: true, posterUrl: true, category: true }, take: 3 }),
    prisma.community.findMany({ where: { name: like(term) }, select: { name: true, slug: true, iconUrl: true }, take: 3 }),
  ]);
  ok(res, [
    ...users.map((u) => ({ kind: 'person', label: u.displayName, sub: `@${u.username}`, username: u.username, imageUrl: u.avatarUrl, verified: u.verified, isOrganization: u.isOrganization, href: `/u/${u.username}` })),
    ...comps.map((c) => ({ kind: 'competition', label: c.title, sub: c.category, imageUrl: c.posterUrl, href: `/competitions/${c.slug}` })),
    ...boards.map((b) => ({ kind: 'community', label: b.name, sub: 'Discussion board', imageUrl: b.iconUrl, href: `/discussion/${b.slug}` })),
  ]);
}

export async function recent(req: Request, res: Response) {
  const rows = await prisma.searchHistory.findMany({ where: { userId: me(req).id }, orderBy: { createdAt: 'desc' }, take: 10 });
  ok(res, rows.map((r) => r.query));
}

export async function clearRecent(req: Request, res: Response) {
  await prisma.searchHistory.deleteMany({ where: { userId: me(req).id } });
  ok(res, []);
}
