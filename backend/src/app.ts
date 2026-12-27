import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { env } from './config/env';
import { logger } from './config/logger';
import api from './routes';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler, notFound } from './middleware/error';
import { uploadRoot, useBlobStorage } from './middleware/upload';
import { sharePostPage } from './services/share-page';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: env.isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'", 'https://accounts.google.com'],
              frameSrc: ['https://accounts.google.com', 'https://maps.google.com', 'https://www.google.com'],
              connectSrc: ["'self'", 'https://accounts.google.com', 'wss:'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com', 'https://*.public.blob.vercel-storage.com'],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com'],
              fontSrc: ["'self'", 'data:'],
            },
          }
        : false,
    }),
  );
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.clientOrigins.includes(origin)),
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  if (env.NODE_ENV !== 'test') app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url?.startsWith('/uploads') ?? false } }));

  // local uploads (development / self-hosting); on Vercel new uploads live in Vercel Blob
  if (!useBlobStorage) app.use('/uploads', express.static(uploadRoot, { maxAge: '7d', immutable: true, fallthrough: false }));
  app.use('/api', apiLimiter, api);
  // shared post links: the app page with a link preview (photo, author, text) for WhatsApp & co.
  app.get('/post/:id', apiLimiter, sharePostPage);

  // In production the built frontend is served by the API for a single-origin deploy.
  const web = resolve(__dirname, '../../frontend/dist');
  if (env.isProd && existsSync(web)) {
    app.use(express.static(web, { maxAge: '1h', index: false }));
    app.get(/^(?!\/api|\/uploads|\/socket\.io).*/, (_req, res) => res.sendFile(resolve(web, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
