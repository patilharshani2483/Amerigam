import type { Request, Response } from 'express';
import { z } from 'zod';
import { me } from '../middleware/auth';
import { fileUrl } from '../middleware/upload';
import { created, ok } from '../utils/response';
import { parse } from '../utils/validate';
import { createStory, deleteStory, listStories, storyViewers, viewStory } from '../services/story.service';

const createStorySchema = z.object({ caption: z.string().trim().max(200).optional() });

export async function list(req: Request, res: Response) {
  ok(res, await listStories(req.user?.id));
}

export async function create(req: Request, res: Response) {
  const { caption } = parse(createStorySchema, req.body);
  created(res, await createStory(me(req), fileUrl(req.file), caption));
}

export async function view(req: Request, res: Response) {
  ok(res, await viewStory(me(req), String(req.params.id)));
}

export async function viewers(req: Request, res: Response) {
  ok(res, await storyViewers(me(req), String(req.params.id)));
}

export async function remove(req: Request, res: Response) {
  ok(res, await deleteStory(me(req), String(req.params.id)));
}
