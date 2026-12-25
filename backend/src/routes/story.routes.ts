import { Router } from 'express';
import * as c from '../controllers/story.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { imageUpload } from '../middleware/upload';
import { storyLimiter } from '../middleware/rateLimit';

const r = Router();
r.get('/', optionalAuth, c.list);
r.post('/', requireAuth, storyLimiter, imageUpload.single('image'), c.create);
r.post('/:id/view', requireAuth, c.view);
r.get('/:id/viewers', requireAuth, c.viewers);
r.delete('/:id', requireAuth, c.remove);
export default r;
