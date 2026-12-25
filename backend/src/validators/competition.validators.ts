import { z } from 'zod';
import { PARTICIPATION_TYPES, PREDICTION_SIDES } from '../constants/enums';

const phone = z
  .string()
  .trim()
  .regex(/^[+\d][\d\s-]{6,18}$/, 'Enter a valid phone number');

export const bookingSchema = z
  .object({
    persons: z.coerce.number().int().min(1, 'Select at least one person').max(10),
    contactName: z.string().trim().min(2, 'Enter your name').max(60),
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    phone,
    holders: z.array(z.string().trim().max(60)).max(10).default([]),
  })
  .refine((v) => v.holders.filter(Boolean).length <= v.persons, {
    message: 'More names than persons selected',
    path: ['holders'],
  });

export const participationSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your name').max(60),
    age: z.coerce.number().int().min(10, 'Minimum age is 10').max(100),
    city: z.string().trim().min(2, 'Enter your city').max(60),
    state: z.string().trim().min(2, 'Enter your state').max(60),
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    phone,
    type: z.enum(PARTICIPATION_TYPES, { errorMap: () => ({ message: 'Choose a participation type' }) }),
    teamName: z.string().trim().max(60).optional(),
  })
  .refine((v) => v.type !== 'TEAM' || (v.teamName && v.teamName.length >= 2), {
    message: 'Enter your team name',
    path: ['teamName'],
  });

export const predictionSchema = z.object({
  pick: z.enum(PREDICTION_SIDES),
  stakeCAP: z.coerce.number().int().min(10, 'Minimum stake is 10 CAP').max(5000),
});

export const createCompetitionSchema = z.object({
  title: z.string().trim().min(3).max(120),
  category: z.string().trim().min(2).max(40),
  tags: z.string().trim().max(200).default(''),
  posterUrl: z.string().trim().min(1).max(500),
  gallery: z.array(z.string().max(500)).max(12).default([]),
  description: z.string().trim().min(10).max(5000),
  startsAt: z.coerce.date(),
  venue: z.string().trim().min(2).max(120),
  address: z.string().trim().min(2).max(240),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  prizeAP: z.coerce.number().int().min(0).max(1_000_000).default(0),
  ticketPriceCAP: z.coerce.number().int().min(0).max(1_000_000).default(0),
  participationFeeCAP: z.coerce.number().int().min(0).max(1_000_000).default(0),
  capacity: z.coerce.number().int().min(1).max(1_000_000).default(1000),
});

export const createMarketSchema = z.object({
  title: z.string().trim().min(3).max(120),
  sideA: z.string().trim().min(1).max(60),
  sideB: z.string().trim().min(1).max(60),
  logoA: z.string().trim().max(500).optional(),
  logoB: z.string().trim().max(500).optional(),
  stakeCAP: z.coerce.number().int().min(10).max(5000).default(50),
  closesAt: z.coerce.date(),
  competitionId: z.string().cuid().optional(),
});

export const resolveMarketSchema = z.object({ result: z.enum(PREDICTION_SIDES) });
