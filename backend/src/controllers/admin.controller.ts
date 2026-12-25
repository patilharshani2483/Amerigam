import { like } from '../utils/like';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { NOTIFICATION_TYPES, ROLES } from '../constants/enums';
import { me } from '../middleware/auth';
import { fileUrl } from '../middleware/upload';
import { ApiError } from '../utils/ApiError';
import { slugify } from '../utils/codes';
import { created, ok } from '../utils/response';
import { parse } from '../utils/validate';
import { createCompetitionSchema, createMarketSchema, resolveMarketSchema } from '../validators/competition.validators';
import { notify } from '../services/notification.service';
import { award } from '../services/achievement.service';

export async function stats(_req: Request, res: Response) {
  const [users, posts, comments, communities, competitions, tickets, participations, predictions, headlines] = await Promise.all([
    prisma.user.count({ where: { isSystem: false } }),
    prisma.post.count(),
    prisma.comment.count(),
    prisma.community.count(),
    prisma.competition.count(),
    prisma.ticket.count(),
    prisma.participation.count(),
    prisma.prediction.count(),
    prisma.headline.count({ where: { active: true } }),
  ]);
  ok(res, { users, posts, comments, communities, competitions, tickets, participations, predictions, activeHeadlines: headlines });
}

export async function users(req: Request, res: Response) {
  const q = z.string().trim().max(60).default('').parse(req.query.q ?? '');
  const rows = await prisma.user.findMany({
    where: { isSystem: false, ...(q ? { OR: [{ username: like(q) }, { email: like(q) }, { displayName: like(q) }] } : {}) },
    select: { id: true, email: true, username: true, displayName: true, avatarUrl: true, role: true, verified: true, credits: true, respectCount: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  ok(res, rows);
}

const userUpdate = z.object({ role: z.enum(ROLES).optional(), verified: z.boolean().optional(), creditsDelta: z.number().int().min(-100000).max(100000).optional() });

export async function updateUser(req: Request, res: Response) {
  const input = parse(userUpdate, req.body);
  const id = String(req.params.id);
  if (id === me(req).id && input.role && input.role !== 'ADMIN') throw ApiError.badRequest('You cannot remove your own admin role');
  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(input.role ? { role: input.role } : {}),
      ...(input.verified !== undefined ? { verified: input.verified } : {}),
      ...(input.creditsDelta ? { credits: { increment: input.creditsDelta } } : {}),
    },
    select: { id: true, role: true, verified: true, credits: true },
  });
  ok(res, user);
}

export async function createCompetition(req: Request, res: Response) {
  const body = { ...req.body, gallery: typeof req.body.gallery === 'string' ? JSON.parse(req.body.gallery || '[]') : req.body.gallery };
  const input = parse(createCompetitionSchema, { ...body, posterUrl: fileUrl(req.file) ?? body.posterUrl });
  const base = slugify(input.title) || 'competition';
  let slug = base;
  for (let i = 2; await prisma.competition.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;
  const competition = await prisma.competition.create({ data: { ...input, slug, gallery: JSON.stringify(input.gallery) } });
  created(res, competition);
}

export async function deleteCompetition(req: Request, res: Response) {
  await prisma.competition.delete({ where: { id: String(req.params.id) } });
  ok(res, { deleted: true });
}

export async function createMarket(req: Request, res: Response) {
  const input = parse(createMarketSchema, req.body);
  const market = await prisma.predictionMarket.create({ data: input });
  created(res, market);
}

/** Settle a prediction: winners share the whole pool in proportion to their stakes, and earn 10 AP. */
export async function resolveMarket(req: Request, res: Response) {
  const { result } = parse(resolveMarketSchema, req.body);
  const market = await prisma.predictionMarket.findUnique({ where: { id: String(req.params.id) }, include: { predictions: true } });
  if (!market) throw ApiError.notFound('Prediction');
  if (market.result) throw ApiError.conflict('This prediction is already resolved');
  const pool = market.predictions.reduce((s, p) => s + p.stakeCAP, 0);
  const winners = market.predictions.filter((p) => p.pick === result);
  const winStake = winners.reduce((s, p) => s + p.stakeCAP, 0);

  await prisma.$transaction(async (tx) => {
    await tx.predictionMarket.update({ where: { id: market.id }, data: { result, resolvedAt: new Date() } });
    for (const p of market.predictions) {
      const payout = p.pick === result && winStake > 0 ? Math.floor((p.stakeCAP * pool) / winStake) : 0;
      await tx.prediction.update({ where: { id: p.id }, data: { payoutCAP: payout } });
      if (payout > 0) await tx.user.update({ where: { id: p.userId }, data: { credits: { increment: payout }, points: { increment: 10 } } });
    }
  });
  const winnerName = result === 'A' ? market.sideA : market.sideB;
  for (const p of market.predictions) {
    const won = p.pick === result;
    await notify(p.userId, {
      type: NOTIFICATION_TYPES.PREDICTION,
      message: won ? `${winnerName} won. Your prediction paid out!` : `${winnerName} won. Better luck next time.`,
      link: '/predict',
    });
    if (won) await award(p.userId, 'oracle');
  }
  ok(res, { result, pool, winners: winners.length });
}

export async function deleteContent(req: Request, res: Response) {
  const type = z.enum(['post', 'comment', 'community']).parse(req.params.type);
  const id = String(req.params.id);
  if (type === 'community') await prisma.community.delete({ where: { id } });
  else throw ApiError.badRequest('Use DELETE /posts/:id or /comments/:id (admins are allowed)');
  ok(res, { deleted: true });
}
