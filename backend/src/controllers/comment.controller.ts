import type { Request, Response } from 'express';
import { prisma } from '../config/db';
import { NOTIFICATION_TYPES } from '../constants/enums';
import { me } from '../middleware/auth';
import { ApiError } from '../utils/ApiError';
import { ok } from '../utils/response';
import { notify } from '../services/notification.service';
import { checkRespectAchievements } from '../services/achievement.service';
import { releaseCommentRespect } from '../services/respect.service';
import { broadcast } from '../sockets';

export async function toggleRespect(req: Request, res: Response) {
  const userId = me(req).id;
  const comment = await prisma.comment.findUnique({ where: { id: String(req.params.id) } });
  if (!comment) throw ApiError.notFound('Comment');
  if (comment.authorId === userId) throw ApiError.badRequest('You cannot give Respect to your own comment');
  const key = { userId_commentId: { userId, commentId: comment.id } };
  const existing = await prisma.commentRespect.findUnique({ where: key });
  await prisma.$transaction([
    existing ? prisma.commentRespect.delete({ where: key }) : prisma.commentRespect.create({ data: { userId, commentId: comment.id } }),
    prisma.user.update({ where: { id: comment.authorId }, data: { respectCount: { [existing ? 'decrement' : 'increment']: 1 } } }),
  ]);
  const count = await prisma.commentRespect.count({ where: { commentId: comment.id } });
  if (!existing) {
    const community = comment.communityId ? await prisma.community.findUnique({ where: { id: comment.communityId }, select: { slug: true } }) : null;
    await notify(comment.authorId, {
      type: NOTIFICATION_TYPES.RESPECT,
      message: `@${req.user!.username} gave your comment Respect`,
      link: comment.postId ? `/post/${comment.postId}` : community ? `/discussion/${community.slug}` : undefined,
      actorId: userId,
    });
    await checkRespectAchievements(comment.authorId);
  }
  broadcast('comment:counts', { commentId: comment.id, postId: comment.postId, respects: count });
  broadcast('ranking:changed', { userId: comment.authorId });
  ok(res, { respected: !existing, count });
}

export async function remove(req: Request, res: Response) {
  const user = me(req);
  const comment = await prisma.comment.findUnique({ where: { id: String(req.params.id) } });
  if (!comment) throw ApiError.notFound('Comment');
  if (comment.authorId !== user.id && user.role !== 'ADMIN') throw ApiError.forbidden();
  await prisma.$transaction(async (tx) => {
    await releaseCommentRespect(tx, [comment.id]);
    await tx.comment.delete({ where: { id: comment.id } });
  });
  ok(res, { deleted: true });
}
