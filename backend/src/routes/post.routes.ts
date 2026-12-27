import { Router } from 'express';
import * as c from '../controllers/post.controller';
import * as cc from '../controllers/comment.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';
import { imageUpload } from '../middleware/upload';

export const feedRoutes = Router().get('/', optionalAuth, c.feed);

const r = Router();
r.post('/', requireAuth, imageUpload.single('image'), c.create);
r.get('/:id', optionalAuth, c.getOne);
r.delete('/:id', requireAuth, c.remove);
r.get('/:id/respects', optionalAuth, c.listRespects);
r.post('/:id/respect', requireAuth, c.toggleRespect);
r.post('/:id/react', requireAuth, c.react);
r.post('/:id/repost', requireAuth, c.toggleRepost);
r.post('/:id/save', requireAuth, c.toggleSave);
r.post('/:id/share', requireAuth, c.share);
r.get('/:id/topics', optionalAuth, c.listTopics);
r.post('/:id/topics', requireAuth, c.createTopic);
r.get('/:id/topics/:topicId', optionalAuth, c.getTopic);
r.get('/:id/comments', optionalAuth, c.listComments);
r.post('/:id/comments', requireAuth, imageUpload.single('image'), c.addComment);
export default r;

export const commentRoutes = Router()
  .post('/:id/respect', requireAuth, cc.toggleRespect)
  .delete('/:id', requireAuth, cc.remove);
