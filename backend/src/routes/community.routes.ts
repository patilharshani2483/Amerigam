import { Router } from 'express';
import * as c from '../controllers/community.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { imageUpload } from '../middleware/upload';

const r = Router();
r.get('/topics', c.topics);
r.get('/', optionalAuth, c.list);
r.post('/', requireAuth, imageUpload.single('icon'), c.create);
r.get('/:slug', optionalAuth, c.detail);
r.post('/:slug/join', requireAuth, c.join);
r.delete('/:slug/join', requireAuth, c.leave);
r.post('/:slug/invites', requireAuth, c.invite);
r.get('/:slug/comments', optionalAuth, c.listComments);
r.post('/:slug/comments', requireAuth, imageUpload.single('image'), c.addComment);
export default r;
