import { prisma } from '../config/db';
import { NOTIFICATION_TYPES } from '../constants/enums';
import { notify } from './notification.service';

/**
 * Achievement catalogue. Keys are stable; names/icons map to the badge art on
 * "Profile Achievement Page 1" (4 Rare, 4 Easy).
 */
export const ACHIEVEMENTS = [
  { key: 'golden-helmet', name: 'Golden Helmet', rarity: 'RARE', iconUrl: '/assets/icons/achievements/rare-helmet.png', description: 'Earn 25 Respect from the community. One of the rarest achievements because it is hard to earn.' },
  { key: 'oracle', name: 'Oracle', rarity: 'RARE', iconUrl: '/assets/icons/achievements/rare-car.png', description: 'Call the winner of a prediction correctly.' },
  { key: 'pole-position', name: 'Pole Position', rarity: 'RARE', iconUrl: '/assets/icons/achievements/rare-wheel.png', description: 'Reach the top 3 of the Amerigam ranking.' },
  { key: 'founder', name: 'Founder', rarity: 'RARE', iconUrl: '/assets/icons/achievements/rare-circuit.png', description: 'Create a discussion board that grows to 5 members.' },
  { key: 'first-words', name: 'First Words', rarity: 'EASY', iconUrl: '/assets/icons/achievements/easy-trophy.png', description: 'Publish your first post.' },
  { key: 'front-row', name: 'Front Row', rarity: 'EASY', iconUrl: '/assets/icons/achievements/easy-stopwatch.png', description: 'Book your first competition ticket.' },
  { key: 'suited-up', name: 'Suited Up', rarity: 'EASY', iconUrl: '/assets/icons/achievements/easy-suit.png', description: 'Register as a participant in a competition.' },
  { key: 'voice', name: 'Voice of the Board', rarity: 'EASY', iconUrl: '/assets/icons/achievements/easy-shield.png', description: 'Join the conversation with your first comment.' },
] as const;

export type AchievementKey = (typeof ACHIEVEMENTS)[number]['key'];

/** Idempotently award an achievement; notifies on first award. */
export async function award(userId: string, key: AchievementKey) {
  const achievement = await prisma.achievement.findUnique({ where: { key } });
  if (!achievement) return;
  const existing = await prisma.userAchievement.findUnique({
    where: { userId_achievementId: { userId, achievementId: achievement.id } },
  });
  if (existing) return;
  await prisma.userAchievement.create({ data: { userId, achievementId: achievement.id } });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
  await notify(userId, {
    type: NOTIFICATION_TYPES.ACHIEVEMENT,
    message: `Achievement unlocked: ${achievement.name}`,
    link: user ? `/u/${user.username}?tab=achievements` : undefined,
  });
}

export async function checkRespectAchievements(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { respectCount: true } });
  if (user && user.respectCount >= 25) await award(userId, 'golden-helmet');
}
