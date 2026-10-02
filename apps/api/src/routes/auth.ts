import {
  newId,
  normaliseEmail,
  profileColour,
  validateCredentials,
  validateRegistration,
  hasErrors,
} from '@scheduler/core';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { verifyAppleToken, verifyGoogleToken, type ProviderIdentity } from '../auth/providers';
import { hashPassword, verifyPassword } from '../auth/password';
import {
  createRefreshToken,
  hashRefreshToken,
  refreshExpiry,
  signAccessToken,
} from '../auth/tokens';
import { createDb, type Database } from '../db/client';
import { sessions, users, type UserRow } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { badRequest, conflict, unauthorized } from '../lib/errors';
import { effectivePlan } from '../lib/planSync';
import { sendVerification } from './emails';

/**
 * Apple hands the name to the client once, on the very first authorization, and
 * never again — so the client forwards it here. It only ever fills a blank on
 * the caller's own record, so trusting it costs nothing.
 */
const nameFields = {
  firstName: z.string().trim().max(80).optional(),
  lastName: z.string().trim().max(80).optional(),
};

const appleBody = z.object({
  identityToken: z.string().min(1),
  deviceId: z.string().optional(),
  ...nameFields,
});
const googleBody = z.object({ idToken: z.string().min(1), deviceId: z.string().optional() });
const refreshBody = z.object({ refreshToken: z.string().min(1) });

const registerBody = z.object({
  email: z.string(),
  password: z.string(),
  deviceId: z.string().optional(),
});

const loginBody = z.object({
  email: z.string(),
  password: z.string(),
  deviceId: z.string().optional(),
});

/** Case-insensitive, because an address typed into a form is not a password. */
const byEmail = (email: string) => sql`lower(${users.email}) = ${normaliseEmail(email)}`;

type Provider = 'apple' | 'google';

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
  };
}

/** Only ever fills blanks: a name the person edited in the app is never undone. */
function missingProfileFields(existing: UserRow, identity: ProviderIdentity) {
  const patch: Partial<UserRow> = {};
  if (!existing.firstName && identity.firstName) patch.firstName = identity.firstName;
  if (!existing.lastName && identity.lastName) patch.lastName = identity.lastName;
  if (!existing.avatarUrl && identity.avatarUrl) patch.avatarUrl = identity.avatarUrl;
  if (!existing.email && identity.email) patch.email = identity.email;
  // The provider has already checked the address, which a typed-in one has not.
  if (!existing.emailVerified && identity.email) patch.emailVerified = true;
  return patch;
}

async function upsertUser(db: Database, provider: Provider, identity: ProviderIdentity) {
  const column = provider === 'apple' ? users.appleSub : users.googleSub;
  const [existing] = await db.select().from(users).where(eq(column, identity.subject)).limit(1);

  if (existing) {
    const patch = missingProfileFields(existing, identity);
    if (Object.keys(patch).length === 0) return existing;

    const [updated] = await db
      .update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, existing.id))
      .returning();
    return updated!;
  }

  const [created] = await db
    .insert(users)
    .values({
      id: newId(),
      email: identity.email,
      firstName: identity.firstName,
      lastName: identity.lastName,
      avatarUrl: identity.avatarUrl,
      emailVerified: Boolean(identity.email),
      appleSub: provider === 'apple' ? identity.subject : null,
      googleSub: provider === 'google' ? identity.subject : null,
    })
    .returning();
  return created!;
}

async function issueSession(
  db: Database,
  secret: string,
  user: { id: string; plan: 'free' | 'pro'; planExpiresAt: Date | null },
  deviceId: string | undefined,
  familyId = newId(),
) {
  const refreshToken = createRefreshToken();
  await db.insert(sessions).values({
    id: newId(),
    userId: user.id,
    tokenHash: await hashRefreshToken(refreshToken),
    familyId,
    deviceId: deviceId ?? null,
    expiresAt: refreshExpiry(),
  });

  return {
    accessToken: await signAccessToken(secret, { sub: user.id, plan: effectivePlan(user) }),
    refreshToken,
  };
}

export const authRoutes = new Hono<AppBindings>()
  .post('/apple', async (c) => {
    const body = appleBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('identityToken is required');

    const clientIds = c.env.APPLE_CLIENT_ID.split(',').map((id) => id.trim()).filter(Boolean);
    const verified = await verifyAppleToken(body.data.identityToken, clientIds);
    if (!verified) throw unauthorized('Apple token rejected');

    const identity = {
      ...verified,
      firstName: body.data.firstName ?? null,
      lastName: body.data.lastName ?? null,
    };

    const db = createDb(c.env.DATABASE_URL);
    const user = await upsertUser(db, 'apple', identity);
    const tokens = await issueSession(db, c.env.JWT_SECRET, user, body.data.deviceId);
    return c.json({ ...tokens, user: toAccount(user) });
  })

  .post('/google', async (c) => {
    const body = googleBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('idToken is required');

    const clientIds = c.env.GOOGLE_CLIENT_IDS.split(',').map((id) => id.trim()).filter(Boolean);
    const identity = await verifyGoogleToken(body.data.idToken, clientIds);
    if (!identity) throw unauthorized('Google token rejected');

    const db = createDb(c.env.DATABASE_URL);
    const user = await upsertUser(db, 'google', identity);
    const tokens = await issueSession(db, c.env.JWT_SECRET, user, body.data.deviceId);
    return c.json({ ...tokens, user: toAccount(user) });
  })

  .post('/register', async (c) => {
    const body = registerBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Registration payload is malformed');

    // The same rules the form ran, so the server cannot be talked past it.
    const errors = validateRegistration({ ...body.data, confirmPassword: body.data.password });
    delete errors.confirmPassword;
    if (hasErrors(errors)) {
      return c.json({ error: 'Some details need fixing', fields: errors }, 400);
    }

    const db = createDb(c.env.DATABASE_URL);
    const email = normaliseEmail(body.data.email);

    const [taken] = await db.select({ id: users.id }).from(users).where(byEmail(email)).limit(1);
    if (taken) {
      throw conflict('That address already has an account. Sign in instead.');
    }

    const [user] = await db
      .insert(users)
      .values({
        id: newId(),
        email,
        // The name comes in the profile step that follows.
        passwordHash: await hashPassword(body.data.password),
        // Nobody has proved this address belongs to them yet.
        emailVerified: false,
      })
      .returning();

    // Best effort: an address that cannot be confirmed yet still gets an
    // account, it simply cannot accept invitations sent to it.
    await sendVerification(db, c.env, user!.id, email);

    const tokens = await issueSession(db, c.env.JWT_SECRET, user!, body.data.deviceId);
    return c.json({ ...tokens, user: toAccount(user!) }, 201);
  })

  .post('/login', async (c) => {
    const body = loginBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Credentials payload is malformed');

    const errors = validateCredentials(body.data);
    if (hasErrors(errors)) {
      return c.json({ error: 'Some details need fixing', fields: errors }, 400);
    }

    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(byEmail(body.data.email)).limit(1);

    // One message for both a missing account and a wrong password, so this
    // cannot be used to find out who has an account here.
    const ok = await verifyPassword(body.data.password, user?.passwordHash ?? null);
    if (!user || !ok) throw unauthorized('Incorrect email or password');

    const tokens = await issueSession(db, c.env.JWT_SECRET, user, body.data.deviceId);
    return c.json({ ...tokens, user: toAccount(user) });
  })

  .post('/refresh', async (c) => {
    const body = refreshBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('refreshToken is required');

    const db = createDb(c.env.DATABASE_URL);
    const tokenHash = await hashRefreshToken(body.data.refreshToken);
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, tokenHash))
      .limit(1);

    if (!session) throw unauthorized('Unknown refresh token');

    // A replayed token means it leaked; drop the whole family rather than just this row.
    if (session.revokedAt || session.expiresAt < new Date()) {
      await db
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(and(eq(sessions.familyId, session.familyId), isNull(sessions.revokedAt)));
      throw unauthorized('Refresh token reuse detected');
    }

    const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    if (!user) throw unauthorized('User no longer exists');

    await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, session.id));
    const tokens = await issueSession(
      db,
      c.env.JWT_SECRET,
      user,
      session.deviceId ?? undefined,
      session.familyId,
    );
    return c.json(tokens);
  })

  .post('/logout', async (c) => {
    const body = refreshBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('refreshToken is required');

    const db = createDb(c.env.DATABASE_URL);
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.tokenHash, await hashRefreshToken(body.data.refreshToken)));
    return c.body(null, 204);
  });
