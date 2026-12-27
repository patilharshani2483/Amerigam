import type { Prisma } from '@prisma/client';

export const publicUserSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  verified: true,
  isOrganization: true,
  role: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserSelect }>;

/** Prisma include for a post, with viewer-specific flags when viewerId is set. */
export function postInclude(viewerId?: string) {
  const viewer = viewerId ?? '__nobody__';
  return {
    author: { select: publicUserSelect },
    community: { select: { id: true, slug: true, name: true } },
    _count: { select: { comments: true, respects: true, reposts: true } },
    respects: { where: { userId: viewer }, select: { userId: true }, take: 1 },
    saves: { where: { userId: viewer }, select: { userId: true }, take: 1 },
    reposts: { where: { userId: viewer }, select: { userId: true }, take: 1 },
    reactions: { select: { userId: true, type: true } },
  } satisfies Prisma.PostInclude;
}

type PostRow = Prisma.PostGetPayload<{ include: ReturnType<typeof postInclude> }>;

/** viewerId picks out the viewer's own reaction; anything that isn't a string (e.g. an Array.map index) is ignored. */
export function serializePost(p: PostRow, viewerId?: unknown) {
  const viewer = typeof viewerId === 'string' ? viewerId : undefined;
  return {
    id: p.id,
    content: p.content,
    imageUrl: p.imageUrl,
    linkUrl: p.linkUrl,
    layout: p.layout,
    createdAt: p.createdAt,
    author: p.author,
    community: p.community,
    counts: { comments: p._count.comments, respects: p._count.respects, reposts: p._count.reposts },
    reactions: summariseReactions(p.reactions),
    viewer: {
      respected: p.respects.length > 0,
      saved: p.saves.length > 0,
      reposted: p.reposts.length > 0,
      reaction: (viewer && p.reactions.find((r) => r.userId === viewer)?.type) || null,
    },
  };
}

/** Count per reaction type, e.g. { love: 3, inspiring: 1 }. */
export function summariseReactions(rows: { type: string }[]) {
  const out: Record<string, number> = {};
  for (const r of rows) out[r.type] = (out[r.type] ?? 0) + 1;
  return out;
}

export function commentInclude(viewerId?: string) {
  const viewer = viewerId ?? '__nobody__';
  return {
    author: { select: publicUserSelect },
    _count: { select: { respects: true, replies: true } },
    respects: { where: { userId: viewer }, select: { userId: true }, take: 1 },
  } satisfies Prisma.CommentInclude;
}

type CommentRow = Prisma.CommentGetPayload<{ include: ReturnType<typeof commentInclude> }>;

export function serializeComment(c: CommentRow) {
  return {
    id: c.id,
    content: c.content,
    imageUrl: c.imageUrl,
    parentId: c.parentId,
    createdAt: c.createdAt,
    author: c.author,
    counts: { respects: c._count.respects, replies: c._count.replies },
    viewer: { respected: c.respects.length > 0 },
  };
}

export function serializeCompetition<T extends { tags: string; gallery: string }>(c: T) {
  let gallery: string[] = [];
  try {
    gallery = JSON.parse(c.gallery);
  } catch {
    gallery = [];
  }
  return { ...c, tags: c.tags.split(',').map((t) => t.trim()).filter(Boolean), gallery };
}
