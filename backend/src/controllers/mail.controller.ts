import type { Request, Response } from 'express';
import { prisma } from '../config/db';
import { NOTIFICATION_TYPES } from '../constants/enums';
import { me } from '../middleware/auth';
import { ApiError } from '../utils/ApiError';
import { parseJson } from '../utils/codes';
import { created, ok } from '../utils/response';
import { parse } from '../utils/validate';
import { composeSchema, forwardSchema, mailListSchema, mailUpdateSchema, replySchema } from '../validators/mail.validators';
import { publicUserSelect } from '../services/serializers';
import { createConversation, type MailAttachment } from '../services/mail.service';
import { emitToUser } from '../sockets';
import { notify } from '../services/notification.service';

async function participantOrThrow(conversationId: string, userId: string) {
  const p = await prisma.conversationParticipant.findUnique({ where: { conversationId_userId: { conversationId, userId } } });
  if (!p || p.deleted) throw ApiError.notFound('Conversation');
  return p;
}

function serializeMessage(m: { id: string; body: string; attachments: string; quickReplies: string; createdAt: Date; sender: unknown }) {
  return {
    id: m.id,
    body: m.body,
    createdAt: m.createdAt,
    sender: m.sender,
    attachments: parseJson<MailAttachment[]>(m.attachments, []),
    quickReplies: parseJson<string[]>(m.quickReplies, []),
  };
}

export async function list(req: Request, res: Response) {
  const userId = me(req).id;
  const { filter } = parse(mailListSchema, req.query);
  const links = await prisma.conversationParticipant.findMany({
    where: { userId, deleted: false, ...(filter === 'starred' ? { starred: true } : {}) },
    include: {
      conversation: {
        include: {
          participants: { where: { userId: { not: userId } }, include: { user: { select: publicUserSelect } } },
          messages: { orderBy: { createdAt: 'desc' }, take: 1, include: { sender: { select: publicUserSelect } } },
        },
      },
    },
    orderBy: { conversation: { lastMessageAt: 'desc' } },
    take: 100,
  });
  const items = links
    .map((l) => {
      const last = l.conversation.messages[0];
      const unread = !!last && last.sender.id !== userId && (!l.lastReadAt || l.lastReadAt < last.createdAt);
      return {
        id: l.conversationId,
        subject: l.conversation.subject,
        lastMessageAt: l.conversation.lastMessageAt,
        starred: l.starred,
        unread,
        counterpart: last && last.sender.id !== userId ? last.sender : l.conversation.participants[0]?.user ?? null,
        preview: last ? serializeMessage(last) : null,
      };
    })
    .filter((i) => filter !== 'unread' || i.unread);
  ok(res, items);
}

export async function unreadCount(req: Request, res: Response) {
  const userId = me(req).id;
  const links = await prisma.conversationParticipant.findMany({
    where: { userId, deleted: false },
    select: { lastReadAt: true, conversation: { select: { messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { senderId: true, createdAt: true } } } } },
  });
  const unread = links.filter((l) => {
    const last = l.conversation.messages[0];
    return last && last.senderId !== userId && (!l.lastReadAt || l.lastReadAt < last.createdAt);
  }).length;
  ok(res, { unread });
}

export async function detail(req: Request, res: Response) {
  const userId = me(req).id;
  const id = String(req.params.id);
  const link = await participantOrThrow(id, userId);
  const conversation = await prisma.conversation.findUniqueOrThrow({
    where: { id },
    include: {
      participants: { include: { user: { select: publicUserSelect } } },
      messages: { orderBy: { createdAt: 'asc' }, include: { sender: { select: publicUserSelect } } },
    },
  });
  await prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId: id, userId } }, data: { lastReadAt: new Date() } });
  ok(res, {
    id: conversation.id,
    subject: conversation.subject,
    starred: link.starred,
    participants: conversation.participants.map((p) => p.user),
    messages: conversation.messages.map(serializeMessage),
  });
}

async function resolveRecipients(usernames: string[], senderId: string) {
  const names = [...new Set(usernames.map((u) => u.replace(/^@/, '')))];
  const users = await prisma.user.findMany({ where: { username: { in: names }, isSystem: false }, select: { id: true, username: true } });
  const missing = names.filter((n) => !users.some((u) => u.username === n));
  if (missing.length) throw new ApiError(404, 'RECIPIENT_NOT_FOUND', `No user called @${missing[0]}`);
  const ids = users.map((u) => u.id).filter((id) => id !== senderId);
  if (!ids.length) throw ApiError.badRequest('Add someone other than yourself');
  return ids;
}

export async function compose(req: Request, res: Response) {
  const sender = me(req);
  const input = parse(composeSchema, req.body);
  const recipientIds = await resolveRecipients(input.to, sender.id);
  const conversation = await createConversation({ senderId: sender.id, recipientIds, subject: input.subject, body: input.body });
  created(res, { id: conversation.id });
}

export async function reply(req: Request, res: Response) {
  const sender = me(req);
  const id = String(req.params.id);
  await participantOrThrow(id, sender.id);
  const { body } = parse(replySchema, req.body);
  const now = new Date();
  const message = await prisma.message.create({ data: { conversationId: id, senderId: sender.id, body }, include: { sender: { select: publicUserSelect } } });
  await prisma.conversation.update({ where: { id }, data: { lastMessageAt: now } });
  await prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId: id, userId: sender.id } }, data: { lastReadAt: now } });
  // A reply resurfaces the thread for everyone (undo soft-deletes).
  const others = await prisma.conversationParticipant.findMany({ where: { conversationId: id, userId: { not: sender.id } }, include: { user: { select: { isSystem: true } } } });
  await prisma.conversationParticipant.updateMany({ where: { conversationId: id }, data: { deleted: false } });
  await Promise.all(
    others
      .filter((o) => !o.user.isSystem)
      .map(async (o) => {
        emitToUser(o.userId, 'mail:new', { conversationId: id });
        await notify(o.userId, { type: NOTIFICATION_TYPES.MAIL, message: `@${sender.username} replied`, link: `/mailbox/${id}`, actorId: sender.id });
      }),
  );
  created(res, serializeMessage(message));
}

export async function forward(req: Request, res: Response) {
  const sender = me(req);
  const id = String(req.params.id);
  await participantOrThrow(id, sender.id);
  const input = parse(forwardSchema, req.body);
  const recipientIds = await resolveRecipients(input.to, sender.id);
  const source = await prisma.conversation.findUniqueOrThrow({
    where: { id },
    include: { messages: { orderBy: { createdAt: 'desc' }, take: 1, include: { sender: { select: { displayName: true } } } } },
  });
  const last = source.messages[0];
  const body = `${input.note ? input.note + '\n\n' : ''}---------- Forwarded message ----------\nFrom: ${last.sender.displayName}\nSubject: ${source.subject}\n\n${last.body}`;
  const conversation = await createConversation({
    senderId: sender.id,
    recipientIds,
    subject: `Fwd: ${source.subject}`,
    body,
    attachments: parseJson<MailAttachment[]>(last.attachments, []),
  });
  created(res, { id: conversation.id });
}

export async function update(req: Request, res: Response) {
  const userId = me(req).id;
  const id = String(req.params.id);
  await participantOrThrow(id, userId);
  const input = parse(mailUpdateSchema, req.body);
  const updated = await prisma.conversationParticipant.update({
    where: { conversationId_userId: { conversationId: id, userId } },
    data: {
      ...(input.starred !== undefined ? { starred: input.starred } : {}),
      ...(input.read !== undefined ? { lastReadAt: input.read ? new Date() : null } : {}),
    },
  });
  ok(res, { starred: updated.starred });
}

/** Deletes the thread from your mailbox only. */
export async function remove(req: Request, res: Response) {
  const userId = me(req).id;
  const id = String(req.params.id);
  await participantOrThrow(id, userId);
  await prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId: id, userId } }, data: { deleted: true, starred: false } });
  ok(res, { deleted: true });
}
