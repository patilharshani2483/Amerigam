import { Router } from 'express';
import * as c from '../controllers/auth.controller';
import { optionalAuth } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimit';

const r = Router();
r.get('/config', c.config);
r.post('/check-email', authLimiter, c.checkEmail);
r.post('/register', authLimiter, c.register);
r.post('/login', authLimiter, c.login);
r.post('/google', authLimiter, c.google);
r.post('/logout', c.logout);
r.get('/me', optionalAuth, c.session);
export default r;
