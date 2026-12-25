import type { Prisma } from '@prisma/client';

/**
 * Before deleting comments, give back the Respect their authors earned so
 * User.respectCount (used for ranking) stays consistent. Includes nested replies.
 */
export async function releaseCommentRespect(tx: Prisma.TransactionClient, rootIds: string[]) {
  const ids = new Set(rootIds);
  let frontier = rootIds;
  while (frontier.length) {
    const children = await tx.comment.findMany({ where: { parentId: { in: frontier } }, select: { id: true } });
    frontier = children.map((c) => c.id).filter((id) => !ids.has(id));
    frontier.forEach((id) => ids.add(id));
  }
  const rows = await tx.commentRespect.findMany({
    where: { commentId: { in: [...ids] } },
    select: { comment: { select: { authorId: true } } },
  });
  const perAuthor = new Map<string, number>();
  for (const r of rows) perAuthor.set(r.comment.authorId, (perAuthor.get(r.comment.authorId) ?? 0) + 1);
  for (const [authorId, n] of perAuthor) {
    await tx.user.update({ where: { id: authorId }, data: { respectCount: { decrement: n } } });
  }
}
