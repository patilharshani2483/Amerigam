import { describe, expect, it } from 'vitest';
import { newUser, prisma } from './helpers';

async function board() {
  const owner = await newUser();
  const res = await owner.agent.post('/api/communities').send({ name: `Invite Board ${Date.now()}`, topic: 'Dance' });
  expect(res.status).toBe(201);
  return { owner, slug: res.body.data.slug as string, id: res.body.data.id as string };
}

describe('invite-only boards', () => {
  it('does not let anyone join or post without an invitation', async () => {
    const { slug } = await board();
    const stranger = await newUser();
    const detail = await stranger.agent.get(`/api/communities/${slug}`);
    expect(detail.body.data).toMatchObject({ membership: null, invited: false });

    const join = await stranger.agent.post(`/api/communities/${slug}/join`);
    expect(join.status).toBe(403);
    expect(join.body.error.code).toBe('INVITE_REQUIRED');

    const post = await stranger.agent.post(`/api/communities/${slug}/comments`).field('content', 'hi');
    expect(post.status).toBe(403); // commenting no longer joins you
  });

  it('lets an invited person join once, using up the invitation', async () => {
    const { owner, slug, id } = await board();
    const guest = await newUser();
    const inv = await owner.agent.post(`/api/communities/${slug}/invites`).send({ invite: [guest.user.username] });
    expect(inv.body.data.invited).toBe(1);
    expect((await guest.agent.get(`/api/communities/${slug}`)).body.data.invited).toBe(true);

    const join = await guest.agent.post(`/api/communities/${slug}/join`);
    expect(join.status).toBe(200);
    expect(join.body.data.membership).toBe('MEMBER');
    expect(await prisma.communityInvite.count({ where: { communityId: id } })).toBe(0);
    expect((await guest.agent.post(`/api/communities/${slug}/comments`).field('content', 'hello')).status).toBe(201);

    // after leaving, the used invitation does not let them back in
    await guest.agent.delete(`/api/communities/${slug}/join`);
    expect((await guest.agent.post(`/api/communities/${slug}/join`)).status).toBe(403);
  });

  it('only members can invite, and invites made when creating a board count', async () => {
    const guest = await newUser();
    const owner = await newUser();
    const res = await owner.agent.post('/api/communities').send({ name: `Made With Invite ${Date.now()}`, topic: 'Dance', invite: [guest.user.username] });
    const slug = res.body.data.slug;
    expect((await guest.agent.post(`/api/communities/${slug}/join`)).status).toBe(200);

    const outsider = await newUser();
    const r = await outsider.agent.post(`/api/communities/${slug}/invites`).send({ invite: [guest.user.username] });
    expect(r.status).toBe(403);
  });
});
