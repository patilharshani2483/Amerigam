import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { newUser } from './helpers';
import { createApp } from '../src/app';

describe('post reactions and share previews', () => {
  it('keeps one reaction per person: set, switch, and remove by picking it again', async () => {
    const author = await newUser();
    const post = await author.agent.post('/api/posts').field('content', 'Reaction test post').field('layout', 'FULL');
    expect(post.status).toBe(201);
    const id = post.body.data.id as string;
    const fan = await newUser();

    let r = await fan.agent.post(`/api/posts/${id}/react`).send({ type: 'love' });
    expect(r.body.data).toEqual({ reaction: 'love', reactions: { love: 1 } });
    r = await fan.agent.post(`/api/posts/${id}/react`).send({ type: 'inspiring' });
    expect(r.body.data).toEqual({ reaction: 'inspiring', reactions: { inspiring: 1 } });

    const seen = await fan.agent.get(`/api/posts/${id}`);
    expect(seen.body.data.viewer.reaction).toBe('inspiring');
    expect(seen.body.data.reactions).toEqual({ inspiring: 1 });

    r = await fan.agent.post(`/api/posts/${id}/react`).send({ type: 'inspiring' });
    expect(r.body.data).toEqual({ reaction: null, reactions: {} });
    expect((await fan.agent.post(`/api/posts/${id}/react`).send({ type: 'angry' })).status).toBe(422);
  });

  it('serves link-preview tags for a shared post', async () => {
    const author = await newUser();
    const post = await author.agent.post('/api/posts').field('content', 'Preview <me> on WhatsApp').field('layout', 'FULL');
    const res = await request(createApp()).get(`/post/${post.body.data.id}`);
    expect(res.status).toBe(200);
    expect(res.text).toContain('property="og:title"');
    expect(res.text).toContain('Preview &lt;me&gt; on WhatsApp');
  });
});
