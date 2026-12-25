import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app, newUser, prisma } from './helpers';

// 1×1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const post = (agent: ReturnType<typeof request.agent>, caption = 'Race day') =>
  agent.post('/api/stories').field('caption', caption).attach('image', PNG, { filename: 's.png', contentType: 'image/png' });

describe('stories', () => {
  it('requires a photo and a signed-in user', async () => {
    const { agent } = await newUser();
    expect((await agent.post('/api/stories').field('caption', 'no photo')).status).toBe(400);
    expect((await request(app).post('/api/stories').attach('image', PNG, { filename: 's.png', contentType: 'image/png' })).status).toBe(401);
  });

  it('posts a story, groups it in the tray and tracks seen state + views once per viewer', async () => {
    const author = await newUser();
    const fan = await newUser();
    const created = await post(author.agent);
    expect(created.status).toBe(201);
    const id = created.body.data.id as string;
    expect(created.body.data.imageUrl).toMatch(/^\/uploads\//);

    // the fan sees it as unseen, without the view count
    let tray = (await fan.agent.get('/api/stories')).body.data as { user: { id: string }; hasUnseen: boolean; stories: { id: string; seen: boolean; viewCount?: number }[] }[];
    let g = tray.find((t) => t.user.id === author.user.id)!;
    expect(g.hasUnseen).toBe(true);
    expect(g.stories[0].viewCount).toBeUndefined();

    // viewing twice still counts once; the author's own view never counts
    expect((await fan.agent.post(`/api/stories/${id}/view`)).status).toBe(200);
    expect((await fan.agent.post(`/api/stories/${id}/view`)).status).toBe(200);
    await author.agent.post(`/api/stories/${id}/view`);
    expect(await prisma.storyView.count({ where: { storyId: id } })).toBe(1);

    tray = (await fan.agent.get('/api/stories')).body.data;
    g = tray.find((t) => t.user.id === author.user.id)!;
    expect(g.hasUnseen).toBe(false);

    // the author's own group comes first and shows the count; viewers are author-only
    const mine = (await author.agent.get('/api/stories')).body.data;
    expect(mine[0].user.id).toBe(author.user.id);
    expect(mine[0].stories[0].viewCount).toBe(1);
    expect((await author.agent.get(`/api/stories/${id}/viewers`)).body.data[0].user.id).toBe(fan.user.id);
    expect((await fan.agent.get(`/api/stories/${id}/viewers`)).status).toBe(403);
  });

  it('hides expired stories and only lets the author (or an admin) delete', async () => {
    const author = await newUser();
    const other = await newUser();
    const id = (await post(author.agent, 'old')).body.data.id as string;
    expect((await other.agent.delete(`/api/stories/${id}`)).status).toBe(403);

    await prisma.story.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const tray = (await other.agent.get('/api/stories')).body.data as { stories: { id: string }[] }[];
    expect(tray.flatMap((t) => t.stories).some((s) => s.id === id)).toBe(false);
    expect((await other.agent.post(`/api/stories/${id}/view`)).status).toBe(404);

    expect((await author.agent.delete(`/api/stories/${id}`)).status).toBe(200);
    expect(await prisma.story.findUnique({ where: { id } })).toBeNull();
  });
});
