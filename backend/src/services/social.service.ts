/**
 * Core social actions shared by the HTTP controllers and the live demo activity.
 * Each one enforces the same rules and publishes the same real-time events.
 */
import { prisma } from '../config/db';
import { NOTIFICATION_TYPES } from '../constants/enums';
import { ApiError } from '../utils/ApiError';
import { broadcast } from '../sockets';
import { commentInclude, postInclude, serializeComment, serializePost, summariseReactions } from './serializers';
import { notify } from './notification.service';
import { notifyMentions } from './mention.service';
import { award, checkRespectAchievements } from './achievement.service';

type Actor = { id: string; username: string };

/** Pushes fresh counters for a post to every connected client. */
export async function publishPostCounts(postId: string) {
  const counts = await prisma.post.findUnique({
    where: { id: postId },
    select: { _count: { select: { comments: true, respects: true, reposts: true } } },
  });
  if (counts) broadcast('post:counts', { postId, counts: counts._count });
}

export async function createPost(
  actor: Actor,
  input: { content: string; layout: string; communityId?: string; linkUrl?: string },
  imageUrl: string | null,
) {
  if (!input.content && !imageUrl && !input.linkUrl) throw ApiError.badRequest('Write something, or add an image or a link');
  if (input.communityId) {
    const member = await prisma.communityMember.findUnique({
      where: { userId_communityId: { userId: actor.id, communityId: input.communityId } },
    });
    if (!member) throw ApiError.forbidden('Join the board before posting to it');
  }
  const post = await prisma.post.create({
    data: { ...input, imageUrl, authorId: actor.id },
    include: postInclude(actor.id),
  });
  await award(actor.id, 'first-words');
  await notifyMentions(post.content, actor, `/post/${post.id}`, 'in a post');
  broadcast('post:new', { postId: post.id, authorId: actor.id });
  return serializePost(post, actor.id);
}

/** Respect is one per member per post, never for your own post, and moves the author's ranking. */
export async function togglePostRespect(actor: Actor, postId: string, want?: boolean) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true, authorId: true } });
  if (!post) throw ApiError.notFound('Post');
  if (post.authorId === actor.id) throw ApiError.badRequest('You cannot give Respect to your own post');
  const key = { userId_postId: { userId: actor.id, postId } };
  const existing = await prisma.postRespect.findUnique({ where: key });
  if (want !== undefined && want === !!existing) {
    return { respected: !!existing, count: await prisma.postRespect.count({ where: { postId } }) };
  }
  await prisma.$transaction([
    existing ? prisma.postRespect.delete({ where: key }) : prisma.postRespect.create({ data: { userId: actor.id, postId } }),
    prisma.user.update({ where: { id: post.authorId }, data: { respectCount: { [existing ? 'decrement' : 'increment']: 1 } } }),
  ]);
  const count = await prisma.postRespect.count({ where: { postId } });
  if (!existing) {
    await notify(post.authorId, { type: NOTIFICATION_TYPES.RESPECT, message: `@${actor.username} gave your post Respect`, link: `/post/${postId}`, actorId: actor.id });
    await checkRespectAchievements(post.authorId);
  }
  await publishPostCounts(postId);
  broadcast('ranking:changed', { userId: post.authorId });
  return { respected: !existing, count };
}

export async function addPostComment(
  actor: Actor,
  postId: string,
  input: { content: string; parentId?: string; topicId?: string },
  imageUrl: string | null,
) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true, authorId: true } });
  if (!post) throw ApiError.notFound('Post');
  const topic = input.topicId ? await prisma.postTopic.findUnique({ where: { id: input.topicId } }) : null;
  if (input.topicId && topic?.postId !== postId) throw ApiError.notFound('Discussion');
  const topicId = topic?.id ?? null;
  const parent = input.parentId ? await prisma.comment.findUnique({ where: { id: input.parentId } }) : null;
  if (input.parentId && (parent?.postId !== postId || (parent?.topicId ?? null) !== topicId)) {
    throw ApiError.badRequest('Reply target is not in this discussion');
  }
  const comment = await prisma.comment.create({
    data: { content: input.content, parentId: input.parentId, postId, topicId, authorId: actor.id, imageUrl },
    include: commentInclude(actor.id),
  });
  const link = topic ? `/post/${postId}/discussion/${topic.id}` : `/post/${postId}`;
  await notify(parent?.authorId ?? post.authorId, {
    type: parent ? NOTIFICATION_TYPES.REPLY : NOTIFICATION_TYPES.COMMENT,
    message: `@${actor.username} ${parent ? 'replied to your comment' : topic ? `commented in “${topic.title}” on your post` : 'commented on your post'}`,
    link,
    actorId: actor.id,
  });
  await notifyMentions(input.content, actor, link, 'in a comment');
  await award(actor.id, 'voice');
  broadcast('comment:new', { postId, topicId, commentId: comment.id, authorId: actor.id });
  await publishPostCounts(postId);
  return serializeComment(comment);
}

export async function addBoardComment(actor: Actor, slug: string, input: { content: string; parentId?: string }, imageUrl: string | null) {
  const community = await prisma.community.findUnique({ where: { slug } });
  if (!community) throw ApiError.notFound('Board');
  const parent = input.parentId ? await prisma.comment.findUnique({ where: { id: input.parentId } }) : null;
  if (input.parentId && parent?.communityId !== community.id) throw ApiError.badRequest('Reply target is not on this board');
  // invite-only boards: only members post (commenting no longer joins you automatically)
  const member = await prisma.communityMember.findUnique({ where: { userId_communityId: { userId: actor.id, communityId: community.id } } });
  if (!member) throw new ApiError(403, 'MEMBERS_ONLY', 'Only members can post on this board. Ask a member to invite you.');
  const comment = await prisma.comment.create({
    data: { content: input.content, parentId: input.parentId, communityId: community.id, authorId: actor.id, imageUrl },
    include: commentInclude(actor.id),
  });
  if (parent) {
    await notify(parent.authorId, {
      type: NOTIFICATION_TYPES.REPLY,
      message: `@${actor.username} replied to you in “${community.name}”`,
      link: `/discussion/${community.slug}`,
      actorId: actor.id,
    });
  }
  await notifyMentions(input.content, actor, `/discussion/${community.slug}`, `in “${community.name}”`);
  await award(actor.id, 'voice');
  broadcast('comment:new', { communitySlug: community.slug, commentId: comment.id, authorId: actor.id });
  return serializeComment(comment);
}

export const REACTIONS = ['love', 'inspiring', 'educational', 'fire', 'applause', 'funny'] as const;
export type ReactionType = (typeof REACTIONS)[number];

/** One reaction per person per post: picking the same one again (or null) removes it. */
export async function reactToPost(userId: string, postId: string, type: ReactionType | null) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) throw ApiError.notFound('Post');
  const where = { userId_postId: { userId, postId } };
  const existing = await prisma.postReaction.findUnique({ where });
  let reaction: string | null = null;
  if (!type || existing?.type === type) {
    if (existing) await prisma.postReaction.delete({ where });
  } else {
    await prisma.postReaction.upsert({ where, create: { userId, postId, type }, update: { type, createdAt: new Date() } });
    reaction = type;
  }
  const rows = await prisma.postReaction.findMany({ where: { postId }, select: { type: true } });
  const reactions = summariseReactions(rows);
  broadcast('post:reactions', { postId, reactions });
  return { reaction, reactions };
}
