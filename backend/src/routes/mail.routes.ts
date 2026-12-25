import { Router } from 'express';
import * as c from '../controllers/mail.controller';
import { requireAuth } from '../middleware/auth';

const r = Router();
r.use(requireAuth);
r.get('/', c.list);
r.get('/unread-count', c.unreadCount);
r.post('/', c.compose);
r.get('/:id', c.detail);
r.patch('/:id', c.update);
r.delete('/:id', c.remove);
r.post('/:id/messages', c.reply);
r.post('/:id/forward', c.forward);
export default r;
