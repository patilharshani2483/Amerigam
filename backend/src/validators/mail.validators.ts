import { z } from 'zod';

export const composeSchema = z.object({
  to: z.array(z.string().trim().toLowerCase().min(1)).min(1, 'Add a recipient').max(10),
  subject: z.string().trim().min(1, 'Add a subject').max(160),
  body: z.string().trim().min(1, 'Write a message').max(10_000),
});

export const replySchema = z.object({ body: z.string().trim().min(1, 'Write a message').max(10_000) });

export const forwardSchema = z.object({
  to: z.array(z.string().trim().toLowerCase().min(1)).min(1, 'Add a recipient').max(10),
  note: z.string().trim().max(2000).default(''),
});

export const mailUpdateSchema = z.object({ starred: z.boolean().optional(), read: z.boolean().optional() });

export const mailListSchema = z.object({ filter: z.enum(['all', 'starred', 'unread']).default('all') });
