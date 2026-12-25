import { Router } from 'express';
import * as c from '../controllers/competition.controller';
import { optionalAuth, requireAuth } from '../middleware/auth';

const r = Router();
r.get('/categories', c.categories);
r.get('/', optionalAuth, c.list);
r.get('/:slug', optionalAuth, c.detail);
r.post('/:slug/save', requireAuth, c.toggleSave);
r.post('/:slug/bookings', requireAuth, c.book);
r.post('/:slug/participations', requireAuth, c.participate);
export default r;

export const bookingRoutes = Router().get('/:id', requireAuth, c.getBooking);
export const participationRoutes = Router().get('/:id', requireAuth, c.getParticipation);
export const ticketRoutes = Router().get('/mine', requireAuth, c.myTickets).get('/:code', requireAuth, c.verifyTicket);
export const predictionRoutes = Router().get('/', optionalAuth, c.markets).post('/:id', requireAuth, c.predict);
