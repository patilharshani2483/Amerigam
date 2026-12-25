import type { Request, Response } from 'express';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { me } from '../middleware/auth';
import { fileUrl } from '../middleware/upload';
import { ApiError } from '../utils/ApiError';
import { created, ok } from '../utils/response';
import { parse } from '../utils/validate';
import { headlineSchema, headlineUpdateSchema } from '../validators/content.validators';

const MAX = () => env.MAX_ACTIVE_HEADLINES;

/** Public: the active headlines (never more than the configured maximum, default 6). */
export async function listActive(req: Request, res: Response) {
  const viewer = req.user?.id ?? '__nobody__';
  const rows = await prisma.headline.findMany({
    where: { active: true },
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    take: MAX(),
    include: { saves: { where: { userId: viewer }, select: { userId: true } } },
  });
  ok(res, rows.map(({ saves, ...h }) => ({ ...h, saved: saves.length > 0 })));
}

export async function toggleSave(req: Request, res: Response) {
  const userId = me(req).id;
  const headlineId = String(req.params.id);
  const exists = await prisma.headline.findUnique({ where: { id: headlineId }, select: { id: true } });
  if (!exists) throw ApiError.notFound('Headline');
  const key = { userId_headlineId: { userId, headlineId } };
  const saved = await prisma.savedHeadline.findUnique({ where: key });
  if (saved) await prisma.savedHeadline.delete({ where: key });
  else await prisma.savedHeadline.create({ data: { userId, headlineId } });
  ok(res, { saved: !saved });
}

// ── Admin ───────────────────────────────────────────────────────────────
export async function adminList(_req: Request, res: Response) {
  const rows = await prisma.headline.findMany({
    orderBy: [{ active: 'desc' }, { position: 'asc' }, { createdAt: 'desc' }],
    include: { author: { select: { username: true, displayName: true } } },
  });
  ok(res, { items: rows, maxActive: MAX() });
}

async function assertCapacity(excludeId?: string) {
  const active = await prisma.headline.count({ where: { active: true, ...(excludeId ? { id: { not: excludeId } } : {}) } });
  if (active >= MAX()) {
    throw new ApiError(409, 'HEADLINE_LIMIT', `Only ${MAX()} headlines can be live at once. Deactivate one first.`);
  }
}

export async function create(req: Request, res: Response) {
  const input = parse(headlineSchema, req.body);
  const imageUrl = fileUrl(req.file) ?? input.imageUrl;
  if (!imageUrl) throw new ApiError(422, 'VALIDATION_ERROR', 'Add a headline image');
  if (input.active) await assertCapacity();
  const headline = await prisma.headline.create({
    data: { ...input, imageUrl, authorId: me(req).id },
  });
  created(res, headline);
}

export async function update(req: Request, res: Response) {
  const id = String(req.params.id);
  const input = parse(headlineUpdateSchema, req.body);
  const current = await prisma.headline.findUnique({ where: { id } });
  if (!current) throw ApiError.notFound('Headline');
  if (input.active && !current.active) await assertCapacity(id);
  const imageUrl = fileUrl(req.file) ?? input.imageUrl ?? current.imageUrl;
  const headline = await prisma.headline.update({ where: { id }, data: { ...input, imageUrl } });
  ok(res, headline);
}

export async function remove(req: Request, res: Response) {
  await prisma.headline.delete({ where: { id: String(req.params.id) } });
  ok(res, { deleted: true });
}
