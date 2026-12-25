import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, newUser, prisma } from './helpers';

describe('auth', () => {
  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('registers with a hashed password and an httpOnly session cookie', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'New.Person@Test.dev',
      password: 'Secur3pass',
      displayName: 'New Person',
      username: 'new.person',
      acceptTerms: true,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    const cookie = String(res.headers['set-cookie']);
    expect(cookie).toMatch(/amg_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    const row = await prisma.user.findUnique({ where: { email: 'new.person@test.dev' } });
    expect(row?.passwordHash).toBeTruthy();
    expect(row?.passwordHash).not.toBe('Secur3pass');
  });

  it('rejects invalid registration with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad', password: 'short', acceptTerms: false });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a duplicate email', async () => {
    const body = { email: 'dup@test.dev', password: 'Passw0rd!', displayName: 'Dup', username: 'dup.one', acceptTerms: true };
    await request(app).post('/api/auth/register').send(body);
    const res = await request(app).post('/api/auth/register').send({ ...body, username: 'dup.two' });
    expect(res.status).toBe(409);
  });

  it('logs in, reads the session and logs out', async () => {
    await request(app).post('/api/auth/register').send({ email: 'login@test.dev', password: 'Passw0rd!', displayName: 'Login', username: 'login.user', acceptTerms: true });
    const agent = request.agent(app);
    expect((await agent.post('/api/auth/login').send({ email: 'login@test.dev', password: 'wrong-pass1' })).status).toBe(401);
    expect((await agent.post('/api/auth/login').send({ email: 'login@test.dev', password: 'Passw0rd!' })).status).toBe(200);
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.username).toBe('login.user');
    await agent.post('/api/auth/logout');
    const after = await agent.get('/api/auth/me');
    expect(after.status).toBe(200);
    expect(after.body.data.user).toBeNull();
  });

  it('protects private routes', async () => {
    expect((await request(app).get('/api/mailbox')).status).toBe(401);
    expect((await request(app).get('/api/feed')).status).toBe(200);
    const { agent } = await newUser();
    expect((await agent.get('/api/mailbox')).status).toBe(200);
  });

  it('reports google sign-in as unavailable when not configured', async () => {
    const res = await request(app).post('/api/auth/google').send({ credential: 'x'.repeat(40) });
    expect(res.status).toBe(503);
  });
});
