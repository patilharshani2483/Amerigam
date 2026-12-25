import { prisma } from '../config/db';
import { NOTIFICATION_TYPES } from '../constants/enums';
import { notify } from './notification.service';

const MENTION = /(^|[^a-z0-9._@])@([a-z0-9._]{3,30})/gi;

/** Distinct, lower-cased usernames mentioned as @username in a text. */
export function extractMentions(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(MENTION)) out.add(m[2].toLowerCase().replace(/\.+$/, ''));
  return [...out].slice(0, 10);
}

/** Notifies everyone mentioned in `text` (except the author and system accounts). */
export async function notifyMentions(text: string, actor: { id: string; username: string }, link: string, where: string) {
  const names = extractMentions(text).filter((n) => n !== actor.username);
  if (!names.length) return;
  const users = await prisma.user.findMany({ where: { username: { in: names }, isSystem: false }, select: { id: true } });
  await Promise.all(
    users.map((u) =>
      notify(u.id, { type: NOTIFICATION_TYPES.MENTION, message: `@${actor.username} mentioned you ${where}`, link, actorId: actor.id }),
    ),
  );
}
