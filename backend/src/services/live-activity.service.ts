/**
 * Live demo activity (development only, behind DEMO_LIVE_ACTIVITY=true).
 *
 * Every few seconds one seeded member does something real: gives Respect, comments,
 * publishes a post with one of the original Amerigam images, replies on a board,
 * makes a prediction or follows someone. Every action goes through the same service
 * functions as the HTTP API, so the rules (no self-Respect, one Respect per member,
 * credit checks…) and the real-time events are identical. Nothing is faked on the client.
 */
import { prisma } from '../config/db';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { NOTIFICATION_TYPES, SYSTEM_MAILER_USERNAME } from '../constants/enums';
import { broadcast } from '../sockets';
import { notify } from './notification.service';
import { addBoardComment, addPostComment, createPost, togglePostRespect } from './social.service';
import { createStory } from './story.service';

const QUIET_USERS = ['ramaks', 'amerigam', SYSTEM_MAILER_USERNAME]; // the demo viewer and staff never act on their own

const IMG = '/assets/images';
const POST_POOL: { text: string; image?: string; layout?: 'FULL' | 'SIDE' }[] = [
  { text: 'Race week energy is unmatched. Who is watching qualifying tonight?', image: `${IMG}/competitions/gallery/monaco-car.jpg` },
  { text: 'Tunnel exit at full throttle. Nothing sounds like Monaco.', image: `${IMG}/competitions/gallery/monaco-tunnel.jpg` },
  { text: 'Hairpin heroes. The slowest corner with the loudest crowd.', image: `${IMG}/competitions/gallery/monaco-hairpin.jpg`, layout: 'SIDE' },
  { text: 'Grandstands filling up early today 🔥', image: `${IMG}/competitions/gallery/monaco-stands.jpg` },
  { text: 'Street sessions > gym sessions. Change my mind.', image: `${IMG}/posts/post-street-court.jpg`, layout: 'SIDE' },
  { text: 'Night drives clear the head before a big weekend.', image: `${IMG}/posts/post-coastal-car.jpg`, layout: 'SIDE' },
  { text: 'Rehearsal number 47. The footwork is finally clicking.', image: `${IMG}/posts/post-moonwalk-spotlight.jpg`, layout: 'SIDE' },
  { text: 'Long road home after the final whistle.', image: `${IMG}/posts/post-desert-road.jpg` },
  { text: 'World Cup fever is back and the posters are 🔥', image: `${IMG}/competitions/world-cup-we-are.jpg`, layout: 'SIDE' },
  { text: 'Valorant Champions bracket is out. Predictions in the comments 👇', image: `${IMG}/competitions/valorant-champions.jpg`, layout: 'SIDE' },
  { text: 'Respect to everyone who stayed for the full rehearsal today. That is how routines are built.' },
  { text: 'Discipline is choosing what you want most over what you want now.' },
  { text: 'Who else is booking tickets for the Japanese GP? Looking for a crew.' },
  { text: 'Hot take: the best dance moves are the ones that look effortless.' },
];
const STORY_POOL: [string, string | null][] = [
  ['competitions/gallery/monaco-car.jpg', 'Pit lane walk 🏁'],
  ['competitions/gallery/monaco-hairpin.jpg', 'View from the harbour'],
  ['competitions/nba-finals.jpg', 'Courtside tonight'],
  ['competitions/t20-world-cup.jpg', 'Nets session done ✅'],
  ['communities/community-04.jpg', 'Rehearsal in progress'],
  ['communities/community-06.jpg', null],
  ['posts/post-red-dunk.jpg', 'Fly high'],
  ['posts/post-coastal-car.jpg', 'Sunset drive'],
  ['competitions/world-cup-final-ny.jpg', 'NYC, see you at the final'],
  ['login/login-discipline.jpg', 'Early start.'],
];
const COMMENT_POOL = [
  'This is unreal 🔥', 'Absolutely deserved!', 'Respect for the consistency.', 'Need more of this on my feed.',
  'The detail here is insane.', 'Saving this one.', 'Who else got goosebumps?', 'Legend behaviour.',
  'Took notes. Trying this tomorrow.', 'Best post of the week, easily.', 'The timing on this 👏', 'Iconic.',
];
const BOARD_POOL = [
  'The lean in Smooth Criminal still blows my mind.', 'Footwork drills every morning — game changer.',
  'Anyone have tips for spinning on carpet? 😅', 'The live shows hit different compared to the videos.',
  'Rewatched the 1983 performance today. Still perfect.', 'Balance and timing are everything in this style.',
];

const pick = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

async function randomActor() {
  const n = await prisma.user.count({ where: { isSystem: false, role: 'USER', username: { notIn: QUIET_USERS } } });
  if (!n) return null;
  const [u] = await prisma.user.findMany({
    where: { isSystem: false, role: 'USER', username: { notIn: QUIET_USERS } },
    select: { id: true, username: true, credits: true },
    skip: Math.floor(Math.random() * n),
    take: 1,
  });
  return u ?? null;
}

async function recentPost(notBy: string) {
  const posts = await prisma.post.findMany({ where: { authorId: { not: notBy } }, orderBy: { createdAt: 'desc' }, take: 25, select: { id: true } });
  return posts.length ? pick(posts) : null;
}

const ACTIONS: [number, (a: { id: string; username: string; credits: number }) => Promise<string | null>][] = [
  [40, async (a) => {
    const p = await recentPost(a.id);
    if (!p) return null;
    const r = await togglePostRespect(a, p.id, true);
    return r.respected ? `@${a.username} respected a post` : null;
  }],
  [24, async (a) => {
    const p = await recentPost(a.id);
    if (!p) return null;
    await addPostComment(a, p.id, { content: pick(COMMENT_POOL) }, null);
    return `@${a.username} commented`;
  }],
  [12, async (a) => {
    const item = pick(POST_POOL);
    await createPost(a, { content: item.text, layout: item.layout ?? 'FULL' }, item.image ?? null);
    return `@${a.username} posted`;
  }],
  [12, async (a) => {
    const boards = await prisma.community.findMany({ select: { slug: true }, take: 12 });
    if (!boards.length) return null;
    await addBoardComment(a, pick(boards).slug, { content: pick(BOARD_POOL) }, null);
    return `@${a.username} replied on a board`;
  }],
  [7, async (a) => {
    const markets = await prisma.predictionMarket.findMany({
      where: { result: null, closesAt: { gt: new Date() }, predictions: { none: { userId: a.id } } },
      select: { id: true },
    });
    const stake = 50 + Math.floor(Math.random() * 4) * 50;
    if (!markets.length || a.credits < stake) return null;
    const m = pick(markets);
    const done = await prisma.$transaction(async (tx) => {
      const debit = await tx.user.updateMany({ where: { id: a.id, credits: { gte: stake } }, data: { credits: { decrement: stake } } });
      if (!debit.count) return false;
      await tx.prediction.create({ data: { userId: a.id, marketId: m.id, pick: Math.random() < 0.5 ? 'A' : 'B', stakeCAP: stake } });
      return true;
    });
    if (!done) return null;
    broadcast('market:changed', { marketId: m.id });
    return `@${a.username} made a prediction`;
  }],
  [8, async (a) => {
    const [img, caption] = pick(STORY_POOL);
    await createStory({ id: a.id, username: a.username, role: 'USER' }, `${IMG}/${img}`, caption ?? undefined);
    return `@${a.username} shared a story`;
  }],
  [5, async (a) => {
    const target = await prisma.user.findFirst({
      where: { isSystem: false, id: { not: a.id }, followers: { none: { followerId: a.id } } },
      select: { id: true },
    });
    if (!target) return null;
    await prisma.follow.create({ data: { followerId: a.id, followingId: target.id } });
    await notify(target.id, { type: NOTIFICATION_TYPES.FOLLOW, message: `@${a.username} started following you`, link: `/u/${a.username}`, actorId: a.id });
    return `@${a.username} followed someone`;
  }],
];
const TOTAL = ACTIONS.reduce((s, [w]) => s + w, 0);

async function tick() {
  const actor = await randomActor();
  if (!actor) return;
  let r = Math.random() * TOTAL;
  const action = ACTIONS.find(([w]) => (r -= w) < 0)![1];
  const what = await action(actor);
  if (what) logger.debug(`[live] ${what}`);
}

/** Keeps the demo stories tray populated: stories expire after 24 h, so top it up when it runs low. */
async function ensureDemoStories() {
  const now = Date.now();
  const active = await prisma.story.count({ where: { expiresAt: { gt: new Date(now) } } });
  if (active >= 6) return;
  for (let i = 0; i < 8 - active; i++) {
    const a = await randomActor();
    if (!a) return;
    const [img, caption] = STORY_POOL[i % STORY_POOL.length];
    const createdAt = new Date(now - Math.random() * 18 * 3600_000);
    await prisma.story.create({
      data: { authorId: a.id, imageUrl: `${IMG}/${img}`, caption, createdAt, expiresAt: new Date(createdAt.getTime() + 24 * 3600_000) },
    });
  }
  broadcast('story:new', { refill: true });
}

export function startLiveActivity() {
  if (!env.DEMO_LIVE_ACTIVITY || env.isProd || env.NODE_ENV === 'test') return () => {};
  logger.info(`Live demo activity on (every ~${Math.round(env.DEMO_LIVE_INTERVAL_MS / 1000)}s). Set DEMO_LIVE_ACTIVITY=false to stop it.`);
  let timer: NodeJS.Timeout;
  let ticks = 0;
  void ensureDemoStories().catch(() => undefined);
  const loop = () => {
    timer = setTimeout(async () => {
      try {
        await tick();
        if (++ticks % 400 === 0) await ensureDemoStories(); // roughly hourly
      } catch (e) {
        logger.debug({ err: (e as Error).message }, '[live] skipped');
      }
      loop();
    }, env.DEMO_LIVE_INTERVAL_MS * (0.6 + Math.random() * 0.8));
  };
  loop();
  return () => clearTimeout(timer);
}
