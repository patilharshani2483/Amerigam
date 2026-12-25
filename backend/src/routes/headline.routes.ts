import { Router } from 'express';
import * as c from '../controllers/headline.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';

const r = Router();
r.get('/', optionalAuth, c.listActive);
r.post('/:id/save', requireAuth, c.toggleSave);
export default r;
