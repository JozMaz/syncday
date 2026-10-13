import {
  MAX_EMAIL_LENGTH,
  PASSWORD_MAX_LENGTH,
  hasErrors,
  newId,
  normaliseEmail,
  profileColour,
  validateCredentials,
  validateRegistration,
} from '@syncday/core';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { hashPassword, needsRehash, verifyPassword } from '../auth/password';
import { verifyAppleToken } from '../auth/providers';
import { claimRefreshToken, issueSession, revokeRefreshToken } from '../auth/sessions';
import { upsertAppleUser } from '../auth/appleUsers';
import { createDb } from '../db/client';
import { users, type UserRow } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { badRequest, conflict, unauthorized } from '../lib/errors';
import { effectivePlan } from '../lib/planSync';
import { allow, tooManyRequests } from '../lib/rateLimit';
import { langOf } from '../lib/i18n/lang';
import { translate, translateFields } from '../lib/i18n/messages';
import { byEmail } from '../lib/users';
import { sendVerification } from './emails';

const deviceId = z.string().max(128).optional();
const email = z.string().max(MAX_EMAIL_LENGTH);
const password = z.string().max(PASSWORD_MAX_LENGTH);

/**
 * Apple hands the name to the client once, on the very first authorization, and
 * never again — so the client forwards it here. It only ever fills a blank on
 * the caller's own record, so trusting it costs nothing.
 */
const appleBody = z.object({
  identityToken: z.string().min(1).max(8192),
  nonce: z.string().min(16).max(256),
  authorizationCode: z.string().max(2048).optional(),
  deviceId,
  firstName: z.string().trim().max(80).optional(),
  lastName: z.string().trim().max(80).optional(),
});
const refreshBody = z.object({ refreshToken: z.string().min(1).max(256) });
const credentialsBody = z.object({ email, password, deviceId });

/** The shape the app stores as the signed-in account. */
export function toAccount(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    color: profileColour(user),
    emailVerified: user.emailVerified,
    onboarded: user.onboardedAt !== null,
    plan: effectivePlan(user),
    accountType: user.accountType,
    hasPassword: user.passwordHash !== null,
    signsInWithApple: user.appleSub !== null,
  };
}

export const authRoutes = new Hono<AppBindings>()
  .post('/apple', async (c) => {
    const body = appleBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('An Apple token and its nonce are required');

    const clientIds = c.env.APPLE_CLIENT_ID.split(',').map((id) => id.trim()).filter(Boolean);
    const verified = await verifyAppleToken(body.data.identityToken, clientIds, body.data.nonce);
    if (!verified) throw unauthorized("Sign in with Apple didn't work. Try again.");

    const db = createDb(c.env.DATABASE_URL);
    const user = await upsertAppleUser(db, {
      ...verified,
      firstName: body.data.firstName ?? null,
      lastName: body.data.lastName ?? null,
    });
    const tokens = await issueSession(db, c.env.JWT_SECRET, user.id, body.data.deviceId);
    return c.json({ ...tokens, user: toAccount(user) });
  })

  .post('/register', async (c) => {
    const body = credentialsBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Registration payload is malformed');

    // The same rules the form ran, so the server cannot be talked past it.
    const errors = validateRegistration({ ...body.data, confirmPassword: body.data.password });
    delete errors.confirmPassword;
    if (hasErrors(errors)) {
      return c.json(
        { error: translate('Some details need fixing', langOf(c)), fields: translateFields(errors, langOf(c)) },
        400,
      );
    }

    const db = createDb(c.env.DATABASE_URL);
    const address = normaliseEmail(body.data.email);

    const [taken] = await db.select({ id: users.id }).from(users).where(byEmail(address)).limit(1);
    if (taken) {
      throw conflict('That address already has an account. Sign in instead.');
    }

    const [user] = await db
      .insert(users)
      .values({
        id: newId(),
        email: address,
        // The name comes in the profile step that follows.
        passwordHash: await hashPassword(body.data.password, c.env.PASSWORD_PEPPER),
        // Nobody has proved this address belongs to them yet.
        emailVerified: false,
      })
      .onConflictDoNothing()
      .returning();
    if (!user) throw conflict('That address already has an account. Sign in instead.');

    // Best effort: an address that cannot be confirmed yet still gets an
    // account, it simply cannot accept invitations sent to it.
    await sendVerification(db, c.env, new URL(c.req.url).origin, user.id, address, langOf(c));

    const tokens = await issueSession(db, c.env.JWT_SECRET, user.id, body.data.deviceId);
    return c.json({ ...tokens, user: toAccount(user) }, 201);
  })

  .post('/login', async (c) => {
    const body = credentialsBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Credentials payload is malformed');

    const errors = validateCredentials(body.data);
    if (hasErrors(errors)) {
      return c.json(
        { error: translate('Some details need fixing', langOf(c)), fields: translateFields(errors, langOf(c)) },
        400,
      );
    }

    // Per address as well as per client, so spreading guesses over many
    // addresses or many machines does not get around the limit.
    if (!(await allow(c.env.LOGIN_LIMITER, `login:${normaliseEmail(body.data.email)}`))) {
      throw tooManyRequests();
    }

    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(byEmail(body.data.email)).limit(1);

    // One message, and the same work, for a missing account and a wrong
    // password, so this cannot be used to find out who has an account here.
    const pepper = c.env.PASSWORD_PEPPER;
    const ok = await verifyPassword(body.data.password, user?.passwordHash ?? null, pepper);
    if (!user || !ok || user.deletedAt) throw unauthorized('Incorrect email or password');

    if (user.passwordHash && needsRehash(user.passwordHash, pepper)) {
      await db
        .update(users)
        .set({ passwordHash: await hashPassword(body.data.password, pepper) })
        .where(eq(users.id, user.id));
    }

    const tokens = await issueSession(db, c.env.JWT_SECRET, user.id, body.data.deviceId);
    return c.json({ ...tokens, user: toAccount(user) });
  })

  .post('/refresh', async (c) => {
    const body = refreshBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('refreshToken is required');

    const db = createDb(c.env.DATABASE_URL);
    const claimed = await claimRefreshToken(db, body.data.refreshToken);
    if (!claimed) throw unauthorized('Refresh token rejected');

    return c.json(
      await issueSession(db, c.env.JWT_SECRET, claimed.userId, claimed.deviceId, claimed.familyId),
    );
  })

  .post('/logout', async (c) => {
    const body = refreshBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('refreshToken is required');

    await revokeRefreshToken(createDb(c.env.DATABASE_URL), body.data.refreshToken);
    return c.body(null, 204);
  });
