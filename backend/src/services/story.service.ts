import { prisma } from '../config/db';
import { ApiError } from '../utils/ApiError';
import { broadcast } from '../sockets';
import { publicUserSelect } from './serializers';
import type { AuthUser } from '../middleware/auth';

export const STORY_TTL_MS = 24 * 60 * 60 * 1000;
export const MAX_ACTIVE_STORIES = 20;

/**
 * Active stories grouped by author, ordered like a stories tray:
 * your own first, then authors with something you haven't seen (newest first), then the rest.
 */
export async function listStories(viewerId?: string) {
  const now = new Date();
  const rows = await prisma.story.findMany({
    where: { expiresAt: { gt: now } },
    orderBy: { createdAt: 'asc' },
    include: {
      author: { select: publicUserSelect },
      views: { where: { viewerId: viewerId ?? '__nobody__' }, select: { viewerId: true }, take: 1 },
      _count: { select: { views: true } },
    },
  });

  const groups = new Map<string, { user: (typeof rows)[number]['author']; stories: ReturnType<typeof shape>[]; latest: number }>();
  function shape(s: (typeof rows)[number]) {
    const mine = s.authorId === viewerId;
    return {
      id: s.id,
      imageUrl: s.imageUrl,
      caption: s.caption,
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      seen: mine || s.views.length > 0,
      // only the author sees how many people viewed it
      viewCount: mine ? s._count.views : undefined,
    };
  }
  for (const s of rows) {
    const g = groups.get(s.authorId) ?? { user: s.author, stories: [], latest: 0 };
    g.stories.push(shape(s));
    g.latest = Math.max(g.latest, s.createdAt.getTime());
    groups.set(s.authorId, g);
  }
  return [...groups.values()]
    .map((g) => ({ user: g.user, stories: g.stories, hasUnseen: g.stories.some((s) => !s.seen), latestAt: new Date(g.latest).toISOString() }))
    .sort((a, b) => {
      if (a.user.id === viewerId) return -1;
      if (b.user.id === viewerId) return 1;
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      return b.latestAt.localeCompare(a.latestAt);
    });
}

export async function createStory(actor: AuthUser, imageUrl: string | undefined, caption: string | undefined) {
  if (!imageUrl) throw ApiError.badRequest('Add a photo to share a story');
  const now = new Date();
  // housekeeping: drop stories that expired more than a day ago
  await prisma.story.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - STORY_TTL_MS) } } });
  const active = await prisma.story.count({ where: { authorId: actor.id, expiresAt: { gt: now } } });
  if (active >= MAX_ACTIVE_STORIES) throw ApiError.badRequest(`You can have up to ${MAX_ACTIVE_STORIES} active stories`);
  const story = await prisma.story.create({
    data: { authorId: actor.id, imageUrl, caption: caption?.trim() || null, expiresAt: new Date(now.getTime() + STORY_TTL_MS) },
  });
  broadcast('story:new', { authorId: actor.id, storyId: story.id });
  return {
    id: story.id,
    imageUrl: story.imageUrl,
    caption: story.caption,
    createdAt: story.createdAt.toISOString(),
    expiresAt: story.expiresAt.toISOString(),
    seen: true,
    viewCount: 0,
  };
}

/** Records that the viewer saw the story (idempotent; your own views are not counted). */
export async function viewStory(viewer: AuthUser, storyId: string) {
  const story = await prisma.story.findUnique({ where: { id: storyId } });
  if (!story || story.expiresAt <= new Date()) throw ApiError.notFound('Story');
  if (story.authorId !== viewer.id) {
    await prisma.storyView.upsert({
      where: { storyId_viewerId: { storyId, viewerId: viewer.id } },
      create: { storyId, viewerId: viewer.id },
      update: {},
    });
  }
  return { seen: true };
}

export async function storyViewers(actor: AuthUser, storyId: string) {
  const story = await prisma.story.findUnique({ where: { id: storyId } });
  if (!story) throw ApiError.notFound('Story');
  if (story.authorId !== actor.id && actor.role !== 'ADMIN') throw ApiError.forbidden();
  const views = await prisma.storyView.findMany({
    where: { storyId },
    orderBy: { viewedAt: 'desc' },
    include: { viewer: { select: publicUserSelect } },
  });
  return views.map((v) => ({ user: v.viewer, viewedAt: v.viewedAt.toISOString() }));
}

export async function deleteStory(actor: AuthUser, storyId: string) {
  const story = await prisma.story.findUnique({ where: { id: storyId } });
  if (!story) throw ApiError.notFound('Story');
  if (story.authorId !== actor.id && actor.role !== 'ADMIN') throw ApiError.forbidden();
  await prisma.story.delete({ where: { id: storyId } });
  broadcast('story:new', { authorId: story.authorId, storyId, deleted: true });
  return { deleted: true };
}
