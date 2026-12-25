import { Router } from 'express';
import * as c from '../controllers/user.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { imageUpload } from '../middleware/upload';

const r = Router();
r.get('/contacts', requireAuth, c.contacts);
r.patch('/me', requireAuth, imageUpload.fields([{ name: 'avatar', maxCount: 1 }, { name: 'hero', maxCount: 1 }]), c.updateMe);
r.get('/me/saved', requireAuth, c.savedItems);
r.get('/:username', optionalAuth, c.profile);
r.post('/:username/follow', requireAuth, c.toggleFollow);
r.get('/:username/posts', optionalAuth, c.posts);
r.get('/:username/photos', optionalAuth, c.photos);
r.get('/:username/memories', optionalAuth, c.memories);
r.get('/:username/achievements', optionalAuth, c.achievements);
r.get('/:username/communities', optionalAuth, c.communities);
export default r;

export const memoryRoutes = Router()
  .post('/', requireAuth, imageUpload.single('image'), c.addMemory)
  .delete('/:id', requireAuth, c.removeMemory);

export const meRoutes = Router()
  .get('/wallet', requireAuth, c.wallet)
  .get('/notifications', requireAuth, c.notifications)
  .post('/notifications/read', requireAuth, c.readNotifications);

export const rankingRoutes = Router().get('/', optionalAuth, c.ranking);
