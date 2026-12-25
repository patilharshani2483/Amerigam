import { describe, expect, it } from 'vitest';
import { newUser, prisma } from './helpers';

describe('posts and respect', () => {
  it('creates a post, respects it and updates the author ranking count', async () => {
    const author = await newUser();
    const fan = await newUser();
    const created = await author.agent.post('/api/posts').field('content', 'Hello Amerigam');
    expect(created.status).toBe(201);
    const id = created.body.data.id as string;

    expect((await author.agent.post(`/api/posts/${id}/respect`)).status).toBe(400);

    const r1 = await fan.agent.post(`/api/posts/${id}/respect`);
    expect(r1.status).toBe(200);
    expect(r1.body.data).toEqual({ respected: true, count: 1 });
    expect((await prisma.user.findUnique({ where: { id: author.user.id } }))?.respectCount).toBe(1);

    const r2 = await fan.agent.post(`/api/posts/${id}/respect`);
    expect(r2.body.data).toEqual({ respected: false, count: 0 });
    expect((await prisma.user.findUnique({ where: { id: author.user.id } }))?.respectCount).toBe(0);
  });

  it('comments, and only the author may delete a post', async () => {
    const author = await newUser();
    const other = await newUser();
    const post = (await author.agent.post('/api/posts').field('content', 'Thread me')).body.data;
    const c = await other.agent.post(`/api/posts/${post.id}/comments`).field('content', 'Nice one');
    expect(c.status).toBe(201);
    const list = await other.agent.get(`/api/posts/${post.id}/comments`);
    expect(list.body.data).toHaveLength(1);
    expect((await other.agent.delete(`/api/posts/${post.id}`)).status).toBe(403);
    expect((await author.agent.delete(`/api/posts/${post.id}`)).status).toBe(200);
  });

  it('rejects an empty post', async () => {
    const { agent } = await newUser();
    expect((await agent.post('/api/posts').field('content', '')).status).toBe(400);
  });
});

describe('links, mentions and suggestions', () => {
  it('shares a post with an http(s) link and rejects unsafe links', async () => {
    const { agent } = await newUser();
    const bad = await agent.post('/api/posts').field('content', 'click').field('linkUrl', 'javascript:alert(1)');
    expect(bad.status).toBe(422);
    const ok = await agent.post('/api/posts').field('content', '').field('linkUrl', 'https://example.com/race');
    expect(ok.status).toBe(201);
    expect(ok.body.data.linkUrl).toBe('https://example.com/race');
  });

  it('notifies members mentioned with @username', async () => {
    const author = await newUser();
    const target = await newUser();
    const res = await author.agent.post('/api/posts').field('content', `See you at the race @${target.user.username}!`);
    expect(res.status).toBe(201);
    const n = await prisma.notification.findFirst({ where: { userId: target.user.id, type: 'MENTION' } });
    expect(n?.link).toBe(`/post/${res.body.data.id}`);
  });

  it('suggests people with avatar and username, also for @queries', async () => {
    const { agent, user } = await newUser();
    const res = await agent.get('/api/search/suggestions').query({ q: `@${user.username}` });
    expect(res.status).toBe(200);
    const person = res.body.data.find((s: { username?: string }) => s.username === user.username);
    expect(person).toMatchObject({ kind: 'person', href: `/u/${user.username}` });
    expect(person).toHaveProperty('imageUrl');
  });

  it('puts board posts in the feed with their community', async () => {
    const { agent, user } = await newUser();
    const board = await prisma.community.create({ data: { slug: `b-${user.id}`, name: 'Test Board', description: '', topic: 'Dance', ownerId: user.id, members: { create: { userId: user.id, role: 'OWNER' } } } });
    const res = await agent.post('/api/posts').field('content', 'Board post').field('communityId', board.id);
    expect(res.status).toBe(201);
    expect(res.body.data.community).toMatchObject({ slug: board.slug, name: 'Test Board' });
  });
});
