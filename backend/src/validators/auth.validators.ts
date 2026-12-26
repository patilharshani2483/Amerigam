import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Za-z]/, 'Password needs at least one letter')
  .regex(/[0-9]/, 'Password needs at least one number');

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(30)
  .regex(/^[a-z0-9._]+$/, 'Use letters, numbers, dots or underscores');

export const checkEmailSchema = z.object({ email });

export const registerSchema = z.object({
  email,
  password,
  displayName: z.string().trim().min(2, 'Enter your name').max(60),
  username,
  /** chosen by the person; "unspecified" (or leaving it out) gives the neutral avatar */
  gender: z.enum(['female', 'male', 'unspecified']).optional(),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the Terms of Service' }) }),
});

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password').max(128) });

export const googleSchema = z.object({
  credential: z.string().min(20),
  acceptTerms: z.boolean().optional(),
});
