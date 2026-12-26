import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, newUser, prisma } from './helpers';
import { DEFAULT_AVATARS, defaultAvatarFor } from '../src/services/avatar.service';

const base = { password: 'Secur3pass', displayName: 'Avatar Person', acceptTerms: true };

describe('gender-based default avatars', () => {
  it('gives a female sign-up a saved female avatar, stable for the same user', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...base, email: 'f@avatar.dev', username: 'f.avatar', gender: 'female' });
    expect(res.status).toBe(201);
    const { avatarUrl, gender } = res.body.data.user;
    expect(gender).toBe('female');
    expect(DEFAULT_AVATARS.female).toContain(avatarUrl);
    expect(avatarUrl).toBe(defaultAvatarFor('female', 'f.avatar'));
    const row = await prisma.user.findUnique({ where: { email: 'f@avatar.dev' } });
    expect(row?.avatarUrl).toBe(avatarUrl); // persisted, so it survives logout / login
  });

  it('gives a male sign-up a male avatar', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...base, email: 'm@avatar.dev', username: 'm.avatar', gender: 'male' });
    expect(DEFAULT_AVATARS.male).toContain(res.body.data.user.avatarUrl);
  });

  it('uses the neutral default when gender is not specified (never guessed from the name)', async () => {
    for (const [email, username, gender, stored] of [['n1@avatar.dev', 'priya.n1', 'unspecified', 'unspecified'], ['n2@avatar.dev', 'rahul.n2', undefined, null]] as const) {
      const res = await request(app).post('/api/auth/register').send({ ...base, email, username, ...(gender ? { gender } : {}) });
      expect(res.status).toBe(201);
      expect(res.body.data.user.avatarUrl).toBeNull();
      expect(res.body.data.user.gender).toBe(stored); // 'unspecified' = asked, chose not to say; null = never asked
    }
  });

  it('rejects an unknown gender value', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...base, email: 'x@avatar.dev', username: 'x.avatar', gender: 'robot' });
    expect(res.status).toBe(422);
  });

  it('switches the default when gender changes, but never replaces an uploaded photo', async () => {
    const { agent, user } = await newUser();
    let res = await agent.patch('/api/users/me').field('gender', 'male');
    expect(res.status).toBe(200);
    expect(res.body.data.user.avatarUrl).toBe(defaultAvatarFor('male', user.username));

    await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: '/uploads/me.jpg' } });
    res = await agent.patch('/api/users/me').field('gender', 'female');
    expect(res.body.data.user.gender).toBe('female');
    expect(res.body.data.user.avatarUrl).toBe('/uploads/me.jpg'); // custom photo keeps priority

    res = await agent.patch('/api/users/me').field('resetAvatar', 'true');
    expect(res.body.data.user.avatarUrl).toBe(defaultAvatarFor('female', user.username));
  });
});
