import { newId } from '@scheduler/core';
import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { verifyAppleToken, verifyGoogleToken, type ProviderIdentity } from '../auth/providers';
import {
  createRefreshToken,
  hashRefreshToken,
  refreshExpiry,
  signAccessToken,
} from '../auth/tokens';
import { createDb, type Database } from '../db/client';
import { sessions, users, type UserRow } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { badRequest, unauthorized } from '../lib/errors';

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

type Provider = 'apple' | 'google';

/** The shape the app stores as the signed-in account. */
export function toAccount(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    avatarUrl: user.avatarUrl,
    plan: user.plan,
  };
}

/** Only ever fills blanks: a name the person edited in the app is never undone. */
function missingProfileFields(existing: UserRow, identity: ProviderIdentity) {
  const patch: Partial<UserRow> = {};
  if (!existing.firstName && identity.firstName) patch.firstName = identity.firstName;
  if (!existing.lastName && identity.lastName) patch.lastName = identity.lastName;
  if (!existing.avatarUrl && identity.avatarUrl) patch.avatarUrl = identity.avatarUrl;
  if (!existing.email && identity.email) patch.email = identity.email;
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
      appleSub: provider === 'apple' ? identity.subject : null,
      googleSub: provider === 'google' ? identity.subject : null,
    })
    .returning();
  return created!;
}

async function issueSession(
  db: Database,
  secret: string,
  user: { id: string; plan: 'free' | 'pro' },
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
    accessToken: await signAccessToken(secret, { sub: user.id, plan: user.plan }),
    refreshToken,
  };
}

export const authRoutes = new Hono<AppBindings>()
  .post('/apple', async (c) => {
    const body = appleBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('identityToken is required');

    const verified = await verifyAppleToken(body.data.identityToken, c.env.APPLE_CLIENT_ID);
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
