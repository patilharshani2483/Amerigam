import { describe, expect, it } from 'vitest';
import { newUser, prisma } from './helpers';

describe('headlines', () => {
  it('only admins may publish', async () => {
    const { agent } = await newUser();
    const res = await agent.post('/api/admin/headlines').field('title', 'Not allowed');
    expect(res.status).toBe(403);
  });

  it('caps active headlines at six', async () => {
    await prisma.headline.deleteMany();
    const { agent } = await newUser({ admin: true });
    for (let i = 0; i < 6; i += 1) {
      const res = await agent.post('/api/admin/headlines').send({ title: `Headline ${i}`, imageUrl: '/assets/headlines/headline-01.jpg', position: i });
      expect(res.status).toBe(201);
    }
    const seventh = await agent.post('/api/admin/headlines').send({ title: 'Too many', imageUrl: '/assets/headlines/headline-01.jpg' });
    expect(seventh.status).toBe(409);
    expect(seventh.body.error.code).toBe('HEADLINE_LIMIT');

    const inactive = await agent.post('/api/admin/headlines').send({ title: 'Draft', imageUrl: '/assets/headlines/headline-01.jpg', active: false });
    expect(inactive.status).toBe(201);

    const list = await agent.get('/api/headlines');
    expect(list.body.data).toHaveLength(6);
  });
});
