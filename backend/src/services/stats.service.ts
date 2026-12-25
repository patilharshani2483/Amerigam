import { prisma } from '../config/db';

/** Rank by respect received, then AP points, then seniority. 1-based. */
export async function rankOf(user: { id: string; respectCount: number; points: number; createdAt: Date }) {
  const ahead = await prisma.user.count({
    where: {
      isSystem: false,
      OR: [
        { respectCount: { gt: user.respectCount } },
        { respectCount: user.respectCount, points: { gt: user.points } },
        { respectCount: user.respectCount, points: user.points, createdAt: { lt: user.createdAt } },
      ],
    },
  });
  return ahead + 1;
}

/** Accuracy (0–100) across resolved predictions. */
export async function predictionAccuracy(userId: string) {
  const resolved = await prisma.prediction.findMany({
    where: { userId, market: { result: { not: null } } },
    select: { pick: true, market: { select: { result: true } } },
  });
  if (resolved.length === 0) return 0;
  const correct = resolved.filter((p) => p.pick === p.market.result).length;
  return Math.round((correct / resolved.length) * 100);
}

/** The four stats shown on every profile: Respect, Star (accuracy %), Rank, Tickets. */
export async function userStats(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, respectCount: true, points: true, createdAt: true, isSystem: true },
  });
  const [rank, accuracy, tickets, participations, followers, following] = await Promise.all([
    user.isSystem ? Promise.resolve(0) : rankOf(user),
    predictionAccuracy(userId),
    prisma.ticket.count({ where: { userId } }),
    prisma.participation.count({ where: { userId } }),
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.follow.count({ where: { followerId: userId } }),
  ]);
  return {
    respect: user.respectCount,
    accuracy,
    rank,
    tickets: tickets + participations,
    points: user.points,
    followers,
    following,
  };
}
