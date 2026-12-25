import { Router } from 'express';
import * as c from '../controllers/search.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';

const r = Router();
r.get('/', optionalAuth, c.search);
r.get('/discover', optionalAuth, c.discover);
r.get('/suggestions', c.suggestions);
r.get('/recent', requireAuth, c.recent);
r.delete('/recent', requireAuth, c.clearRecent);
export default r;
