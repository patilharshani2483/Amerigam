import { prisma } from '../config/db';
import { emitToUser } from '../sockets';

interface NotifyInput {
  type: string;
  message: string;
  link?: string;
  actorId?: string;
}

export async function notify(userId: string, input: NotifyInput) {
  if (input.actorId && input.actorId === userId) return null; // never notify yourself
  const n = await prisma.notification.create({ data: { userId, ...input } });
  emitToUser(userId, 'notification:new', n);
  return n;
}
