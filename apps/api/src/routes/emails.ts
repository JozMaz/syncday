import { MAX_EMAIL_LENGTH, PASSWORD_MAX_LENGTH, hasErrors, validateNewPassword } from '@syncday/core';
import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { hashPassword } from '../auth/password';
import { createDb, type Database } from '../db/client';
import { pushTokens, sessions, users } from '../db/schema';
import { appLink } from '../http/links';
import { inBackground } from '../lib/background';
import { senderFor } from '../lib/email';
import { claimEmailToken, issueEmailToken } from '../lib/emailTokens';
import { badRequest, conflict, notFound } from '../lib/errors';
import type { AppBindings } from '../lib/env';
import { byEmail } from '../lib/users';
import { toAccount } from './auth';

const token = z.string().min(8).max(128);
const tokenBody = z.object({ token });
const forgotBody = z.object({ email: z.string().max(MAX_EMAIL_LENGTH) });
const resetBody = z.object({ token, password: z.string().max(PASSWORD_MAX_LENGTH) });

/** Delivery is best effort: a link that cannot be sent must not fail the call. */
async function deliver(action: Promise<void>): Promise<boolean> {
  try {
    await action;
    return true;
  } catch {
    console.error('email delivery failed');
    return false;
  }
}

async function sendVerification(
  db: Database,
  env: AppBindings['Bindings'],
  origin: string,
  userId: string,
  email: string,
) {
  const issued = await issueEmailToken(db, userId, 'verify');
  if (!issued) return { sent: false, limited: true };
  const link = appLink(origin, 'verify', issued.token);
  const sent = await deliver(senderFor(env).sendVerification({ to: email, link }));
  return { sent: sent && Boolean(env.RESEND_API_KEY), limited: false };
}

async function sendReset(db: Database, env: AppBindings['Bindings'], origin: string, address: string) {
  const [user] = await db.select().from(users).where(byEmail(address)).limit(1);
  // Only an account that has a password can have one reset; the rest sign in
  // through Apple and have nothing to change.
  if (!user?.email || !user.passwordHash || user.deletedAt) return;
  const issued = await issueEmailToken(db, user.id, 'reset');
  if (!issued) return;
  await deliver(
    senderFor(env).sendPasswordReset({ to: user.email, link: appLink(origin, 'reset', issued.token) }),
  );
}

export const emailRoutes = new Hono<AppBindings>()
  /** Asks for the confirmation message again, or a first one. */
  .post('/verify/send', requireAuth, async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(eq(users.id, c.get('user').id)).limit(1);

    if (!user?.email) throw badRequest('This account has no address to confirm');
    if (user.emailVerified) throw conflict('That address is already confirmed');

    const { sent, limited } = await sendVerification(
      db,
      c.env,
      new URL(c.req.url).origin,
      user.id,
      user.email,
    );
    if (limited) throw conflict('A link was sent a moment ago. Check your inbox, or try again in an hour.');
    return c.json({ sent });
  })

  /**
   * Only confirms the signed-in account's own address: a link that reached the
   * wrong inbox, or was opened on somebody else's phone, confirms nothing.
   */
  .post('/verify', requireAuth, async (c) => {
    const body = tokenBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('A confirmation token is required');

    const db = createDb(c.env.DATABASE_URL);
    const claimed = await claimEmailToken(db, body.data.token, 'verify', c.get('user').id);
    if (!claimed) throw conflict('That link has expired, was already used, or belongs to another account');

    const [updated] = await db
      .update(users)
      .set({ emailVerified: true, updatedAt: new Date() })
      .where(eq(users.id, claimed.userId))
      .returning();

    if (!updated) throw notFound('User not found');
    return c.json(toAccount(updated));
  })

  /**
   * Always answers the same way and at once, the sending done afterwards.
   * Saying whether an address has an account, or taking longer when it does,
   * would turn this into a way of finding out who is registered here.
   */
  .post('/password/forgot', async (c) => {
    const body = forgotBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('An email address is required');

    const db = createDb(c.env.DATABASE_URL);
    const work = sendReset(db, c.env, new URL(c.req.url).origin, body.data.email).catch(() => undefined);
    if (!inBackground(c, work)) await work;
    return c.body(null, 204);
  })

  .post('/password/reset', async (c) => {
    const body = resetBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('A token and a password are required');

    const errors = validateNewPassword({
      password: body.data.password,
      confirmPassword: body.data.password,
    });
    delete errors.confirmPassword;
    if (hasErrors(errors)) {
      return c.json({ error: 'Choose a different password', fields: errors }, 400);
    }

    const db = createDb(c.env.DATABASE_URL);
    const claimed = await claimEmailToken(db, body.data.token, 'reset');
    if (!claimed) throw conflict('That link has expired or was already used');

    const now = new Date();
    await db
      .update(users)
      .set({
        passwordHash: await hashPassword(body.data.password, c.env.PASSWORD_PEPPER),
        // Opening the link proved the address is theirs.
        emailVerified: true,
        updatedAt: now,
      })
      .where(eq(users.id, claimed.userId));

    // Whoever prompted this may already be signed in somewhere; changing the
    // password has to end those sessions, and stop their phones hearing about
    // this account.
    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, claimed.userId), isNull(sessions.revokedAt)));
    await db.delete(pushTokens).where(eq(pushTokens.userId, claimed.userId));

    return c.body(null, 204);
  });

export { sendVerification };
