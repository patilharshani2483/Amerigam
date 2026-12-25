import './env'; // resolves DATABASE_URL (incl. Vercel/Neon aliases) before Prisma starts
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});
