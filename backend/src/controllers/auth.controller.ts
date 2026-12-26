import type { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { AUTH_COOKIE, signToken } from '../middleware/auth';
import { ApiError } from '../utils/ApiError';
import { ok, created } from '../utils/response';
import { parse } from '../utils/validate';
import { checkEmailSchema, googleSchema, loginSchema, registerSchema } from '../validators/auth.validators';
import { defaultAvatarFor, normaliseGender, storedGender } from '../services/avatar.service';
import { availableUsername, hashPassword, sessionUserSelect, startingCredits, verifyPassword } from '../services/auth.service';

const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

function setSession(res: Response, userId: string) {
  res.cookie(AUTH_COOKIE, signToken(userId), {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

/** Step 1 of the login screen: tells the UI whether to ask for a password or to create an account. */
export async function checkEmail(req: Request, res: Response) {
  const { email } = parse(checkEmailSchema, req.body);
  const user = await prisma.user.findUnique({ where: { email }, select: { passwordHash: true, googleId: true } });
  ok(res, { exists: !!user, hasPassword: !!user?.passwordHash, google: !!user?.googleId });
}

export async function register(req: Request, res: Response) {
  const input = parse(registerSchema, req.body);
  const [emailTaken, usernameTaken] = await Promise.all([
    prisma.user.findUnique({ where: { email: input.email }, select: { id: true } }),
    prisma.user.findUnique({ where: { username: input.username }, select: { id: true } }),
  ]);
  if (emailTaken) throw ApiError.conflict('An account with this email already exists');
  if (usernameTaken) throw new ApiError(409, 'USERNAME_TAKEN', 'That username is taken');

  const gender = normaliseGender(input.gender);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash: await hashPassword(input.password),
      username: input.username,
      displayName: input.displayName,
      gender: storedGender(input.gender),
      avatarUrl: defaultAvatarFor(gender, input.username),
      credits: startingCredits(),
      termsAcceptedAt: new Date(),
    },
    select: sessionUserSelect,
  });
  setSession(res, user.id);
  created(res, { user });
}

export async function login(req: Request, res: Response) {
  const { email, password } = parse(loginSchema, req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', user && !user.passwordHash ? 'This account uses Google sign-in' : 'Incorrect email or password');
  }
  setSession(res, user.id);
  const session = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: sessionUserSelect });
  ok(res, { user: session });
}

export async function google(req: Request, res: Response) {
  if (!googleClient) throw new ApiError(503, 'GOOGLE_NOT_CONFIGURED', 'Google sign-in is not configured on this server');
  const { credential } = parse(googleSchema, req.body);
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, 'GOOGLE_INVALID', 'Google sign-in could not be verified');
  }
  if (!payload?.email || !payload.email_verified) throw new ApiError(401, 'GOOGLE_INVALID', 'Google account email is not verified');

  const email = payload.email.toLowerCase();
  let user = await prisma.user.findFirst({ where: { OR: [{ googleId: payload.sub }, { email }] } });
  if (user && !user.googleId) {
    user = await prisma.user.update({ where: { id: user.id }, data: { googleId: payload.sub } });
  }
  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        googleId: payload.sub,
        username: await availableUsername(email),
        displayName: payload.name ?? email.split('@')[0],
        avatarUrl: payload.picture ?? null,
        credits: startingCredits(),
        termsAcceptedAt: new Date(),
      },
    });
  }
  setSession(res, user.id);
  const session = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: sessionUserSelect });
  ok(res, { user: session });
}

export async function logout(_req: Request, res: Response) {
  res.clearCookie(AUTH_COOKIE, { path: '/' });
  ok(res, { loggedOut: true });
}

/** Session probe: always 200 so a signed-out visitor produces no failed request. */
export async function session(req: Request, res: Response) {
  if (!req.user) return ok(res, { user: null });
  const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: sessionUserSelect });
  ok(res, { user });
}

export function config(_req: Request, res: Response) {
  ok(res, { googleEnabled: !!googleClient });
}
