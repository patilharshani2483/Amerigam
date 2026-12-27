import type { Request, Response } from 'express';
import { prisma } from '../config/db';
import { me } from '../middleware/auth';
import { fileUrl } from '../middleware/upload';
import { ApiError } from '../utils/ApiError';
import { created, ok } from '../utils/response';
import { cursorArgs, pageQuery, paginate } from '../utils/pagination';
import { parse } from '../utils/validate';
import { createCommentSchema, createPostSchema, createTopicSchema, reactSchema, shareSchema } from '../validators/content.validators';
import { commentInclude, postInclude, publicUserSelect, serializeComment, serializePost } from '../services/serializers';
import { addPostComment, createPost, publishPostCounts, reactToPost, togglePostRespect } from '../services/social.service';
import { createConversation } from '../services/mail.service';
import { releaseCommentRespect } from '../services/respect.service';

export async function feed(req: Request, res: Response) {
  const { cursor, limit } = parse(pageQuery, req.query);
  const rows = await prisma.post.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: postInclude(req.user?.id),
    ...cursorArgs(cursor, limit),
  });
  const page = paginate(rows, limit);
  ok(res, page.items.map((p) => serializePost(p, req.user?.id)), { nextCursor: page.nextCursor });
}

export async function getOne(req: Request, res: Response) {
  const post = await prisma.post.findUnique({ where: { id: String(req.params.id) }, include: postInclude(req.user?.id) });
  if (!post) throw ApiError.notFound('Post');
  ok(res, serializePost(post, req.user?.id));
}

/** Who gave this post AP (Respect), newest first, with the total. */
export async function listRespects(req: Request, res: Response) {
  const postId = String(req.params.id);
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw ApiError.notFound('Post');
  const [count, rows] = await Promise.all([
    prisma.postRespect.count({ where: { postId } }),
    prisma.postRespect.findMany({ where: { postId }, orderBy: { createdAt: 'desc' }, take: 50, select: { createdAt: true, user: { select: publicUserSelect } } }),
  ]);
  ok(res, { count, users: rows.map((r) => ({ ...r.user, givenAt: r.createdAt })) });
}

export async function create(req: Request, res: Response) {
  const input = parse(createPostSchema, req.body);
  created(res, await createPost(req.user!, input, fileUrl(req.file) ?? null));
}

export async function remove(req: Request, res: Response) {
  const user = me(req);
  const post = await prisma.post.findUnique({ where: { id: String(req.params.id) } });
  if (!post) throw ApiError.notFound('Post');
  if (post.authorId !== user.id && user.role !== 'ADMIN') throw ApiError.forbidden();
  await prisma.$transaction(async (tx) => {
    // Respect earned on this post and its comments leaves the authors' totals with it.
    const postRespects = await tx.postRespect.count({ where: { postId: post.id } });
    if (postRespects) await tx.user.update({ where: { id: post.authorId }, data: { respectCount: { decrement: postRespects } } });
    const comments = await tx.comment.findMany({ where: { postId: post.id, parentId: null }, select: { id: true } });
    await releaseCommentRespect(tx, comments.map((c) => c.id));
    await tx.post.delete({ where: { id: post.id } });
  });
  ok(res, { deleted: true });
}

/** Respect is one per user per post, cannot be given to yourself, and counts toward the author's ranking. */
/** Set, change or clear (same type again, or null) the viewer's emoji reaction. */
export async function react(req: Request, res: Response) {
  const { type } = parse(reactSchema, req.body);
  ok(res, await reactToPost(me(req).id, String(req.params.id), type));
}

export async function toggleRespect(req: Request, res: Response) {
  ok(res, await togglePostRespect(me(req), String(req.params.id)));
}

async function toggleJoin(
  model: 'repost' | 'savedPost',
  req: Request,
  res: Response,
  flag: 'reposted' | 'saved',
) {
  const userId = me(req).id;
  const postId = String(req.params.id);
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw ApiError.notFound('Post');
  const where = { userId_postId: { userId, postId } };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const delegate = prisma[model] as any;
  const existing = await delegate.findUnique({ where });
  if (existing) await delegate.delete({ where });
  else await delegate.create({ data: { userId, postId } });
  const count = await delegate.count({ where: { postId } });
  if (model === 'repost') await publishPostCounts(postId);
  ok(res, { [flag]: !existing, count });
}

export const toggleRepost = (req: Request, res: Response) => toggleJoin('repost', req, res, 'reposted');
export const toggleSave = (req: Request, res: Response) => toggleJoin('savedPost', req, res, 'saved');

export async function listComments(req: Request, res: Response) {
  const postId = String(req.params.id);
  const { cursor, limit } = parse(pageQuery, req.query);
  // ?topic=<id> → that discussion; no topic (or "general") → the post's General discussion
  const t = typeof req.query.topic === 'string' && req.query.topic !== 'general' ? req.query.topic : null;
  const rows = await prisma.comment.findMany({
    where: { postId, topicId: t },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: commentInclude(req.user?.id),
    ...cursorArgs(cursor, limit),
  });
  const page = paginate(rows, limit);
  ok(res, page.items.map(serializeComment), { nextCursor: page.nextCursor });
}

export async function addComment(req: Request, res: Response) {
  const input = parse(createCommentSchema, req.body);
  created(res, await addPostComment(me(req), String(req.params.id), input, fileUrl(req.file) ?? null));
}

/** Share a post privately: delivers it into the recipient's mailbox. */
export async function share(req: Request, res: Response) {
  const sender = me(req);
  const { to, note } = parse(shareSchema, req.body);
  const [post, recipient] = await Promise.all([
    prisma.post.findUnique({ where: { id: String(req.params.id) }, include: { author: true } }),
    prisma.user.findUnique({ where: { username: to.replace(/^@/, '') } }),
  ]);
  if (!post) throw ApiError.notFound('Post');
  if (!recipient || recipient.isSystem) throw ApiError.notFound('User');
  const conversation = await createConversation({
    senderId: sender.id,
    recipientIds: [recipient.id],
    subject: `Shared a post by ${post.author.displayName}`,
    body: note || `Hey ${recipient.displayName.split(' ')[0]}, wanted to share something with you.`,
    attachments: [
      {
        type: 'post',
        postId: post.id,
        imageUrl: post.imageUrl,
        excerpt: post.content.slice(0, 200),
        author: { username: post.author.username, displayName: post.author.displayName },
      },
    ],
  });
  ok(res, { conversationId: conversation.id });
}

/* ── A post's discussion board: General (comments without a topic) + the discussions people start ── */

type TopicRow = { id: string; title: string; description: string; createdAt: Date; author: unknown };

async function topicStats(postId: string) {
  // comments and distinct people per discussion (null = General)
  const rows = await prisma.comment.groupBy({ by: ['topicId', 'authorId'], where: { postId }, _count: { _all: true } });
  const stats = new Map<string | null, { comments: number; people: Set<string> }>();
  for (const r of rows) {
    const s = stats.get(r.topicId) ?? { comments: 0, people: new Set<string>() };
    s.comments += r._count._all;
    s.people.add(r.authorId);
    stats.set(r.topicId, s);
  }
  return stats;
}

function serializeTopic(t: TopicRow, s?: { comments: number; people: Set<string> }, authorId?: string) {
  const people = new Set(s?.people ?? []);
  if (authorId) people.add(authorId);
  return { id: t.id, title: t.title, description: t.description, createdAt: t.createdAt, author: t.author, commentCount: s?.comments ?? 0, memberCount: people.size };
}

async function boardFor(postId: string) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true, createdAt: true, author: { select: publicUserSelect } } });
  if (!post) throw ApiError.notFound('Post');
  return post;
}

function general(post: { createdAt: Date; author: unknown }, s?: { comments: number; people: Set<string> }) {
  return serializeTopic({ id: 'general', title: 'General', description: 'Everything about this post', createdAt: post.createdAt, author: post.author }, s);
}

export async function listTopics(req: Request, res: Response) {
  const postId = String(req.params.id);
  const post = await boardFor(postId);
  const [topics, stats] = await Promise.all([
    prisma.postTopic.findMany({ where: { postId }, orderBy: { createdAt: 'asc' }, include: { author: { select: publicUserSelect } } }),
    topicStats(postId),
  ]);
  const items = topics.map((t) => serializeTopic(t, stats.get(t.id), t.authorId));
  // busiest discussions first; General always leads
  items.sort((a, b) => b.commentCount - a.commentCount || +a.createdAt - +b.createdAt);
  ok(res, [general(post, stats.get(null)), ...items]);
}

export async function getTopic(req: Request, res: Response) {
  const postId = String(req.params.id);
  const topicId = String(req.params.topicId);
  const post = await boardFor(postId);
  const stats = await topicStats(postId);
  if (topicId === 'general') return ok(res, general(post, stats.get(null)));
  const t = await prisma.postTopic.findUnique({ where: { id: topicId }, include: { author: { select: publicUserSelect } } });
  if (!t || t.postId !== postId) throw ApiError.notFound('Discussion');
  ok(res, serializeTopic(t, stats.get(t.id), t.authorId));
}

export async function createTopic(req: Request, res: Response) {
  const user = me(req);
  const postId = String(req.params.id);
  await boardFor(postId);
  const input = parse(createTopicSchema, req.body);
  const t = await prisma.postTopic.create({
    data: { postId, authorId: user.id, title: input.title, description: input.description },
    include: { author: { select: publicUserSelect } },
  });
  created(res, serializeTopic(t, undefined, user.id));
}
