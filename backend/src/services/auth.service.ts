import bcrypt from 'bcryptjs';
import { prisma } from '../config/db';
import { env } from '../config/env';

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Generate an available username from a seed (email local-part or display name). */
export async function availableUsername(seed: string) {
  const base =
    seed
      .toLowerCase()
      .replace(/@.*/, '')
      .replace(/[^a-z0-9._]/g, '')
      .slice(0, 24) || 'member';
  let candidate = base.length >= 3 ? base : `${base}user`;
  for (let i = 0; i < 20; i++) {
    const taken = await prisma.user.findUnique({ where: { username: candidate }, select: { id: true } });
    if (!taken) return candidate;
    candidate = `${base}${Math.floor(Math.random() * 9000 + 1000)}`;
  }
  return `${base}${Date.now().toString(36)}`;
}

export const sessionUserSelect = {
  id: true,
  email: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  gender: true,
  heroUrl: true,
  bio: true,
  role: true,
  verified: true,
  isOrganization: true,
  credits: true,
  points: true,
  createdAt: true,
} as const;

export const startingCredits = () => env.STARTING_CREDITS;
