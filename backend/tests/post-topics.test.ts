import { describe, expect, it } from 'vitest';
import { newUser } from './helpers';

describe("a post's discussion board", () => {
  it('keeps General and each started discussion apart', async () => {
    const author = await newUser();
    const post = await author.agent.post('/api/posts').field('content', 'Board test post').field('layout', 'FULL');
    const id = post.body.data.id as string;
    const fan = await newUser();

    // a fresh post has only General
    let board = await fan.agent.get(`/api/posts/${id}/topics`);
    expect(board.status).toBe(200);
    expect(board.body.data.map((t: { id: string }) => t.id)).toEqual(['general']);

    expect((await fan.agent.post(`/api/posts/${id}/topics`).send({ title: 'x' })).status).toBe(422);
    const made = await fan.agent.post(`/api/posts/${id}/topics`).send({ title: 'Best moment', description: 'Which part?' });
    expect(made.status).toBe(201);
    const topicId = made.body.data.id as string;

    await fan.agent.post(`/api/posts/${id}/comments`).field('content', 'in the topic').field('topicId', topicId);
    await author.agent.post(`/api/posts/${id}/comments`).field('content', 'on the post');

    const inTopic = await fan.agent.get(`/api/posts/${id}/comments`).query({ topic: topicId });
    expect(inTopic.body.data.map((c: { content: string }) => c.content)).toEqual(['in the topic']);
    const inGeneral = await fan.agent.get(`/api/posts/${id}/comments`);
    expect(inGeneral.body.data.map((c: { content: string }) => c.content)).toEqual(['on the post']);

    board = await fan.agent.get(`/api/posts/${id}/topics`);
    const byId = Object.fromEntries(board.body.data.map((t: { id: string }) => [t.id, t]));
    expect(byId.general.commentCount).toBe(1);
    expect(byId[topicId]).toMatchObject({ title: 'Best moment', commentCount: 1, memberCount: 1 });
    expect((await fan.agent.get(`/api/posts/${id}/topics/${topicId}`)).body.data.title).toBe('Best moment');

    // a topic from another post is refused
    const other = await author.agent.post('/api/posts').field('content', 'Other post').field('layout', 'FULL');
    const wrong = await fan.agent.post(`/api/posts/${other.body.data.id}/comments`).field('content', 'nope').field('topicId', topicId);
    expect(wrong.status).toBe(404);
  });
});
