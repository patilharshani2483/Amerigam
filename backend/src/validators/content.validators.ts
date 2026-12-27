import { z } from 'zod';
import { COMMUNITY_TOPICS, POST_LAYOUTS } from '../constants/enums';

const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .url('Enter a full link, e.g. https://example.com')
  .refine((u) => /^https?:\/\//i.test(u), 'Only http(s) links can be shared');

export const createPostSchema = z.object({
  // Text is optional when an image (or GIF) or a link is shared; the service enforces "something".
  content: z.string().trim().max(2000).default(''),
  linkUrl: httpUrl.optional().or(z.literal('').transform(() => undefined)),
  layout: z.enum(POST_LAYOUTS).default('FULL'),
  communityId: z.string().cuid().optional(),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'Write a comment').max(1000),
  parentId: z.string().cuid().optional(),
  /** a discussion on the post's board; empty / "general" = the post's General discussion */
  topicId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (!v || v === 'general' ? undefined : v)),
});

export const createTopicSchema = z.object({
  title: z.string().trim().min(3, 'Give the discussion a title (at least 3 characters)').max(60),
  description: z.string().trim().max(160).default(''),
});

export const createCommunitySchema = z.object({
  name: z.string().trim().min(3, 'Board name must be at least 3 characters').max(60),
  topic: z.enum(COMMUNITY_TOPICS, { errorMap: () => ({ message: 'Select a topic' }) }),
  description: z.string().trim().max(160).default(''),
  invite: z.array(z.string().trim().toLowerCase()).max(20).default([]),
});

export const inviteSchema = z.object({
  invite: z.array(z.string().trim().toLowerCase()).min(1, 'Choose at least one person').max(20),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  bio: z.string().trim().max(160).optional(),
  about: z.string().trim().max(4000).optional(),
  gender: z.enum(['female', 'male', 'unspecified']).optional(),
  /** drop the uploaded photo and go back to the default avatar */
  resetAvatar: bool.optional(),
  /** one of the ready-made avatars, picked by the person in "Choose your avatar" */
  defaultAvatar: z.enum(['female-1', 'female-2', 'female-3', 'male-1', 'male-2', 'male-3']).optional(),
});

export const memorySchema = z.object({
  caption: z.string().trim().max(300).default(''),
  isPrivate: bool.default(false),
});

export const shareSchema = z.object({ to: z.string().trim().toLowerCase().min(1), note: z.string().trim().max(500).default('') });

export const searchSchema = z.object({
  q: z.string().trim().max(80).default(''),
  type: z.enum(['all', 'person', 'post', 'competition', 'community']).default('all'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const headlineSchema = z.object({
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().max(240).default(''),
  mediaUrl: z.string().trim().url().max(500).optional().or(z.literal('').transform(() => undefined)),
  linkUrl: z.string().trim().url().max(500).optional().or(z.literal('').transform(() => undefined)),
  position: z.coerce.number().int().min(0).max(99).default(0),
  active: bool.default(true),
  imageUrl: z.string().trim().max(500).optional(),
});

export const headlineUpdateSchema = headlineSchema.partial();

export const reactSchema = z.object({
  type: z.enum(['love', 'inspiring', 'educational', 'fire', 'applause', 'funny']).nullable(),
});
