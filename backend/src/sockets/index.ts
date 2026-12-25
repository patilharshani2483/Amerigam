import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { AUTH_COOKIE } from '../middleware/auth';

let io: Server | null = null;

function tokenFromCookie(cookieHeader?: string) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === AUTH_COOKIE) return decodeURIComponent(v.join('='));
  }
  return null;
}

/** Real-time channel: each authenticated socket joins a private room `user:<id>`. */
export function initSockets(server: HttpServer) {
  io = new Server(server, {
    cors: { origin: env.clientOrigins, credentials: true },
    path: '/socket.io',
  });

  io.use((socket, next) => {
    const token = tokenFromCookie(socket.handshake.headers.cookie) ?? (socket.handshake.auth?.token as string | undefined);
    if (!token) return next(new Error('unauthorized'));
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as { sub: string };
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    void socket.join(`user:${socket.data.userId}`);
    logger.debug({ userId: socket.data.userId }, 'socket connected');
  });
  return io;
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}

/** Public, non-sensitive events every signed-in client listens to (counts, new content). */
export function broadcast(event: string, payload: unknown) {
  io?.emit(event, payload);
}
