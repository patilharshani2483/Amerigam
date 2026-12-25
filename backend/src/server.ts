import { createServer } from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { prisma } from './config/db';
import { initSockets } from './sockets';
import { startLiveActivity } from './services/live-activity.service';

const app = createApp();
const server = createServer(app);
initSockets(server);

server.listen(env.PORT, () => {
  logger.info(`Amerigam API listening on http://localhost:${env.PORT}`);
});
const stopLive = startLiveActivity();

async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  stopLive();
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
