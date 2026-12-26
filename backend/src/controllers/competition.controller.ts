import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { COMPETITION_CATEGORIES, NOTIFICATION_TYPES } from '../constants/enums';
import { me } from '../middleware/auth';
import { ApiError } from '../utils/ApiError';
import { seatFor, shortCode } from '../utils/codes';
import { created, ok } from '../utils/response';
import { parse } from '../utils/validate';
import { bookingSchema, participationSchema, predictionSchema } from '../validators/competition.validators';
import { publicUserSelect, serializeCompetition } from '../services/serializers';
import { sendSystemMail } from '../services/mail.service';
import { sendPassEmail, sendTicketEmail } from '../services/email.service';
import { notify } from '../services/notification.service';
import { award } from '../services/achievement.service';
import { broadcast } from '../sockets';

const listQuery = z.object({
  category: z.string().trim().max(40).optional(),
  saved: z.enum(['true', 'false']).optional(),
});

async function bySlug(slug: string) {
  const c = await prisma.competition.findUnique({ where: { slug } });
  if (!c) throw ApiError.notFound('Competition');
  return c;
}

export async function categories(_req: Request, res: Response) {
  ok(res, COMPETITION_CATEGORIES);
}

export async function list(req: Request, res: Response) {
  const { category, saved } = parse(listQuery, req.query);
  const viewer = req.user?.id ?? '__nobody__';
  if (saved === 'true' && !req.user) throw ApiError.unauthorized();
  const rows = await prisma.competition.findMany({
    where: {
      ...(category ? { category } : {}),
      ...(saved === 'true' ? { saves: { some: { userId: viewer } } } : {}),
    },
    include: { saves: { where: { userId: viewer }, select: { userId: true } } },
    orderBy: { createdAt: 'asc' },
  });
  ok(res, rows.map(({ saves, ...c }) => ({ ...serializeCompetition(c), saved: saves.length > 0 })));
}

export async function detail(req: Request, res: Response) {
  const viewer = req.user?.id ?? '__nobody__';
  const c = await prisma.competition.findUnique({
    where: { slug: String(req.params.slug) },
    include: {
      saves: { where: { userId: viewer }, select: { userId: true } },
      participations: { where: { userId: viewer }, select: { id: true, code: true, status: true } },
      _count: { select: { tickets: true, participations: true } },
    },
  });
  if (!c) throw ApiError.notFound('Competition');
  const { saves, participations, _count, ...rest } = c;
  const myTickets = req.user ? await prisma.ticket.count({ where: { competitionId: c.id, userId: req.user.id } }) : 0;
  ok(res, {
    ...serializeCompetition(rest),
    saved: saves.length > 0,
    participation: participations[0] ?? null,
    myTickets,
    seatsLeft: Math.max(0, c.capacity - _count.tickets),
    participantCount: _count.participations,
  });
}

export async function toggleSave(req: Request, res: Response) {
  const userId = me(req).id;
  const c = await bySlug(String(req.params.slug));
  const key = { userId_competitionId: { userId, competitionId: c.id } };
  const existing = await prisma.savedCompetition.findUnique({ where: key });
  if (existing) await prisma.savedCompetition.delete({ where: key });
  else await prisma.savedCompetition.create({ data: { userId, competitionId: c.id } });
  ok(res, { saved: !existing });
}

/** Book tickets: debits the CAP wallet, issues one ticket per person and mails the passes + receipt. */
export async function book(req: Request, res: Response) {
  const user = me(req);
  const input = parse(bookingSchema, req.body);
  const c = await bySlug(String(req.params.slug));
  if (c.startsAt < new Date()) throw ApiError.badRequest('This competition has already started');
  const total = c.ticketPriceCAP * input.persons;
  const holders = Array.from({ length: input.persons }, (_, i) => input.holders[i]?.trim() || (i === 0 ? input.contactName : `${input.contactName} +${i}`));

  const booking = await prisma.$transaction(async (tx) => {
    const sold = await tx.ticket.count({ where: { competitionId: c.id } });
    if (sold + input.persons > c.capacity) throw ApiError.conflict(`Only ${Math.max(0, c.capacity - sold)} seats left`);
    const debit = await tx.user.updateMany({ where: { id: user.id, credits: { gte: total } }, data: { credits: { decrement: total } } });
    if (debit.count === 0) throw new ApiError(402, 'INSUFFICIENT_CREDITS', `You need ${total} CAP for this booking`);
    const ticketClass = c.ticketPriceCAP >= 300 ? 'VIP' : 'A';
    return tx.booking.create({
      data: {
        code: shortCode('BK'),
        userId: user.id,
        competitionId: c.id,
        persons: input.persons,
        contactName: input.contactName,
        email: input.email,
        phone: input.phone,
        unitPriceCAP: c.ticketPriceCAP,
        totalCAP: total,
        tickets: {
          create: holders.map((holderName, i) => ({
            code: shortCode('', 7),
            userId: user.id,
            competitionId: c.id,
            holderName,
            ticketClass,
            ...seatFor(i),
          })),
        },
      },
      include: { tickets: { orderBy: { createdAt: 'asc' } }, competition: true },
    });
  });

  await sendSystemMail(
    user.id,
    `Your ${c.title} tickets are confirmed`,
    `Hey ${input.contactName.split(' ')[0]},\n\nYour tickets for ${c.title} are confirmed. Below are the entry passes for you${input.persons > 1 ? ' and your team' : ''}.\n\nShow the QR code at gate ${booking.tickets[0].gate}.`,
    [
      {
        type: 'tickets',
        bookingId: booking.id,
        code: booking.code,
        competition: { title: c.title, slug: c.slug, startsAt: c.startsAt.toISOString(), venue: c.venue },
        tickets: booking.tickets.map((t) => ({ code: t.code, holderName: t.holderName, gate: t.gate, seat: t.seat, ticketClass: t.ticketClass })),
        receipt: { item: `${c.title} Ticket`, quantity: input.persons, unitPriceCAP: c.ticketPriceCAP, totalCAP: total },
      },
    ],
  );
  // the real e-mail (Gmail etc.) with QR passes; the result is reported, never faked
  const email = await sendTicketEmail({
    to: input.email,
    name: input.contactName,
    bookingCode: booking.code,
    bookingId: booking.id,
    competition: { title: c.title, startsAt: c.startsAt.toISOString(), venue: c.venue },
    tickets: booking.tickets.map((t) => ({ code: t.code, holderName: t.holderName, gate: t.gate, seat: t.seat, ticketClass: t.ticketClass })),
    totalCAP: total,
  });
  await notify(user.id, { type: NOTIFICATION_TYPES.BOOKING, message: `Booked ${input.persons} ticket(s) for ${c.title}`, link: `/bookings/${booking.id}` });
  await award(user.id, 'front-row');
  broadcast('competition:changed', { slug: c.slug });
  created(res, { ...booking, emailDelivery: { ...email, to: input.email } });
}

export async function participate(req: Request, res: Response) {
  const user = me(req);
  const input = parse(participationSchema, req.body);
  const c = await bySlug(String(req.params.slug));
  if (c.startsAt < new Date()) throw ApiError.badRequest('Registration for this competition has closed');
  const existing = await prisma.participation.findUnique({ where: { userId_competitionId: { userId: user.id, competitionId: c.id } } });
  if (existing) throw ApiError.conflict('You are already registered for this competition');

  const participation = await prisma.$transaction(async (tx) => {
    if (c.participationFeeCAP > 0) {
      const debit = await tx.user.updateMany({ where: { id: user.id, credits: { gte: c.participationFeeCAP } }, data: { credits: { decrement: c.participationFeeCAP } } });
      if (debit.count === 0) throw new ApiError(402, 'INSUFFICIENT_CREDITS', `You need ${c.participationFeeCAP} CAP to participate`);
    }
    return tx.participation.create({
      data: { ...input, teamName: input.type === 'TEAM' ? input.teamName : null, code: shortCode('PP'), userId: user.id, competitionId: c.id },
      include: { competition: true },
    });
  });

  await sendSystemMail(
    user.id,
    `Your ${c.title} participation is confirmed`,
    `Hi ${input.fullName.split(' ')[0]},\nYour participation in ${c.title} is confirmed. Find your participant pass${input.type === 'TEAM' ? ' and your assigned team details' : ''} below.`,
    [
      {
        type: 'participation',
        participationId: participation.id,
        code: participation.code,
        competition: { title: c.title, slug: c.slug, startsAt: c.startsAt.toISOString(), venue: c.venue, posterUrl: c.posterUrl },
        participant: { fullName: input.fullName, type: input.type, teamName: participation.teamName },
        ...(input.type === 'TEAM' ? { teamSheetUrl: '/assets/graphics/mail/team-sheet.jpg' } : {}),
      },
    ],
    ['Let’s discuss on call.', 'Sure'],
  );
  const email = await sendPassEmail({
    to: input.email,
    name: input.fullName,
    code: participation.code,
    participationId: participation.id,
    competition: { title: c.title, startsAt: c.startsAt.toISOString(), venue: c.venue },
    type: input.type,
    teamName: participation.teamName,
  });
  await notify(user.id, { type: NOTIFICATION_TYPES.PARTICIPATION, message: `You're registered for ${c.title}`, link: `/participations/${participation.id}` });
  await award(user.id, 'suited-up');
  broadcast('competition:changed', { slug: c.slug });
  created(res, { ...participation, emailDelivery: { ...email, to: input.email } });
}

export async function getBooking(req: Request, res: Response) {
  const user = me(req);
  const booking = await prisma.booking.findUnique({
    where: { id: String(req.params.id) },
    include: { tickets: { orderBy: { createdAt: 'asc' } }, competition: true },
  });
  if (!booking) throw ApiError.notFound('Booking');
  if (booking.userId !== user.id && user.role !== 'ADMIN') throw ApiError.forbidden();
  ok(res, { ...booking, competition: serializeCompetition(booking.competition) });
}

export async function getParticipation(req: Request, res: Response) {
  const user = me(req);
  const p = await prisma.participation.findUnique({ where: { id: String(req.params.id) }, include: { competition: true } });
  if (!p) throw ApiError.notFound('Participation');
  if (p.userId !== user.id && user.role !== 'ADMIN') throw ApiError.forbidden();
  ok(res, { ...p, competition: serializeCompetition(p.competition) });
}

export async function myTickets(req: Request, res: Response) {
  const userId = me(req).id;
  const [bookings, participations] = await Promise.all([
    prisma.booking.findMany({ where: { userId }, include: { tickets: true, competition: true }, orderBy: { createdAt: 'desc' } }),
    prisma.participation.findMany({ where: { userId }, include: { competition: true }, orderBy: { createdAt: 'desc' } }),
  ]);
  ok(res, { bookings, participations });
}

/** Ticket verification (gate scan). Only the holder or an admin can read a ticket. */
export async function verifyTicket(req: Request, res: Response) {
  const user = me(req);
  const code = String(req.params.code).toUpperCase();
  const t = await prisma.ticket.findUnique({ where: { code }, include: { competition: { select: { title: true, slug: true, startsAt: true, venue: true } } } });
  if (t) {
    if (t.userId !== user.id && user.role !== 'ADMIN') throw ApiError.forbidden();
    return ok(res, { kind: 'ticket', valid: true, code: t.code, holderName: t.holderName, gate: t.gate, seat: t.seat, ticketClass: t.ticketClass, competition: t.competition, bookingId: t.bookingId });
  }
  const p = await prisma.participation.findUnique({ where: { code }, include: { competition: { select: { title: true, slug: true, startsAt: true, venue: true } } } });
  if (!p) throw ApiError.notFound('Ticket');
  if (p.userId !== user.id && user.role !== 'ADMIN') throw ApiError.forbidden();
  ok(res, { kind: 'participation', valid: p.status === 'CONFIRMED', code: p.code, holderName: p.fullName, competition: p.competition, participationId: p.id });
}

// ── Predictions ─────────────────────────────────────────────────────────
export async function markets(req: Request, res: Response) {
  const viewer = req.user?.id ?? '__nobody__';
  const rows = await prisma.predictionMarket.findMany({
    orderBy: [{ result: 'asc' }, { closesAt: 'asc' }],
    include: {
      predictions: {
        orderBy: { createdAt: 'desc' },
        include: { user: { select: publicUserSelect } },
      },
      competition: { select: { slug: true, title: true } },
    },
  });
  ok(
    res,
    rows.map(({ predictions, ...m }) => {
      const a = predictions.filter((p) => p.pick === 'A');
      const b = predictions.filter((p) => p.pick === 'B');
      const mine = predictions.find((p) => p.userId === viewer);
      return {
        ...m,
        open: !m.result && m.closesAt > new Date(),
        totals: { A: a.length, B: b.length, poolCAP: predictions.reduce((s, p) => s + p.stakeCAP, 0) },
        pickers: { A: a.slice(0, 6).map((p) => p.user), B: b.slice(0, 6).map((p) => p.user) },
        mine: mine ? { pick: mine.pick, stakeCAP: mine.stakeCAP, payoutCAP: mine.payoutCAP } : null,
      };
    }),
  );
}

export async function predict(req: Request, res: Response) {
  const user = me(req);
  const input = parse(predictionSchema, req.body);
  const market = await prisma.predictionMarket.findUnique({ where: { id: String(req.params.id) } });
  if (!market) throw ApiError.notFound('Prediction');
  if (market.result || market.closesAt < new Date()) throw ApiError.badRequest('Predictions for this match are closed');
  const existing = await prisma.prediction.findUnique({ where: { userId_marketId: { userId: user.id, marketId: market.id } } });
  if (existing) throw ApiError.conflict('You already made a prediction for this match');
  await prisma.$transaction(async (tx) => {
    const debit = await tx.user.updateMany({ where: { id: user.id, credits: { gte: input.stakeCAP } }, data: { credits: { decrement: input.stakeCAP } } });
    if (debit.count === 0) throw new ApiError(402, 'INSUFFICIENT_CREDITS', `You need ${input.stakeCAP} CAP to place this prediction`);
    await tx.prediction.create({ data: { userId: user.id, marketId: market.id, pick: input.pick, stakeCAP: input.stakeCAP } });
  });
  const credits = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { credits: true } });
  broadcast('market:changed', { marketId: market.id });
  created(res, { pick: input.pick, stakeCAP: input.stakeCAP, credits: credits.credits });
}
