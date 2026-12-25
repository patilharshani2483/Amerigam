import { prisma } from '../config/db';
import { NOTIFICATION_TYPES, SYSTEM_MAILER_USERNAME } from '../constants/enums';
import { emitToUser } from '../sockets';
import { notify } from './notification.service';

export interface TicketAttachment {
  type: 'tickets';
  bookingId: string;
  code: string;
  competition: { title: string; slug: string; startsAt: string; venue: string };
  tickets: { code: string; holderName: string; gate: string; seat: string; ticketClass: string }[];
  receipt: { item: string; quantity: number; unitPriceCAP: number; totalCAP: number };
}

export interface ParticipationAttachment {
  type: 'participation';
  participationId: string;
  code: string;
  competition: { title: string; slug: string; startsAt: string; venue: string; posterUrl: string };
  participant: { fullName: string; type: string; teamName?: string | null };
  teamSheetUrl?: string;
}

export interface PostAttachment {
  type: 'post';
  postId: string;
  imageUrl: string | null;
  excerpt: string;
  author: { username: string; displayName: string };
}

export type MailAttachment = TicketAttachment | ParticipationAttachment | PostAttachment;

interface ConversationInput {
  senderId: string;
  recipientIds: string[];
  subject: string;
  body: string;
  attachments?: MailAttachment[];
  quickReplies?: string[];
}

export async function createConversation({ senderId, recipientIds, subject, body, attachments = [], quickReplies = [] }: ConversationInput) {
  const recipients = [...new Set(recipientIds.filter((id) => id !== senderId))];
  const now = new Date();
  const conversation = await prisma.conversation.create({
    data: {
      subject,
      lastMessageAt: now,
      participants: {
        create: [
          { userId: senderId, lastReadAt: now },
          ...recipients.map((userId) => ({ userId })),
        ],
      },
      messages: {
        create: {
          senderId,
          body,
          attachments: JSON.stringify(attachments),
          quickReplies: JSON.stringify(quickReplies),
        },
      },
    },
  });
  const sender = await prisma.user.findUnique({ where: { id: senderId }, select: { displayName: true } });
  await Promise.all(
    recipients.map(async (userId) => {
      emitToUser(userId, 'mail:new', { conversationId: conversation.id });
      await notify(userId, {
        type: NOTIFICATION_TYPES.MAIL,
        message: `${sender?.displayName ?? 'Someone'} sent you “${subject}”`,
        link: `/mailbox/${conversation.id}`,
        actorId: senderId,
      });
    }),
  );
  return conversation;
}

export async function getSystemMailer() {
  const mailer = await prisma.user.findUnique({ where: { username: SYSTEM_MAILER_USERNAME } });
  if (mailer) return mailer;
  return prisma.user.create({
    data: {
      email: 'events@amerigam.app',
      username: SYSTEM_MAILER_USERNAME,
      displayName: 'Amerigam Events',
      verified: true,
      isSystem: true,
      avatarUrl: '/assets/logos/amerigam-logo.svg',
    },
  });
}

export async function sendSystemMail(toUserId: string, subject: string, body: string, attachments: MailAttachment[], quickReplies: string[] = []) {
  const mailer = await getSystemMailer();
  return createConversation({ senderId: mailer.id, recipientIds: [toUserId], subject, body, attachments, quickReplies });
}
