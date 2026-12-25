import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/db';

export const app = createApp();
export { prisma };

let n = 0;
/** Registers a fresh user and returns an agent that carries its session cookie. */
export async function newUser(opts: { admin?: boolean; credits?: number } = {}) {
  n += 1;
  const id = `${Date.now().toString(36)}${n}`;
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    email: `user${id}@test.dev`,
    password: 'Passw0rd!',
    displayName: `Tester ${n}`,
    username: `tester${id}`,
    acceptTerms: true,
  });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  const user = res.body.data.user as { id: string; username: string };
  if (opts.admin || opts.credits !== undefined) {
    await prisma.user.update({
      where: { id: user.id },
      data: { ...(opts.admin ? { role: 'ADMIN' } : {}), ...(opts.credits !== undefined ? { credits: opts.credits } : {}) },
    });
  }
  return { agent, user };
}

export async function makeCompetition(over: Partial<{ capacity: number; ticketPriceCAP: number; slug: string }> = {}) {
  n += 1;
  return prisma.competition.create({
    data: {
      slug: over.slug ?? `comp-${Date.now().toString(36)}-${n}`,
      title: 'Test Grand Prix',
      category: 'Motorsport',
      posterUrl: '/assets/competitions/poster-01.jpg',
      description: 'A test event',
      startsAt: new Date(Date.now() + 7 * 86400000),
      venue: 'Test Circuit',
      address: '1 Test Road',
      ticketPriceCAP: over.ticketPriceCAP ?? 250,
      capacity: over.capacity ?? 100,
    },
  });
}
