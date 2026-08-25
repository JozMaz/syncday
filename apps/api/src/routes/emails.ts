import { hasErrors, normaliseEmail, validateNewPassword } from '@scheduler/core';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { hashPassword } from '../auth/password';
import { createDb, type Database } from '../db/client';
import { sessions, users } from '../db/schema';
import { senderFor } from '../lib/email';
import { claimEmailToken, emailLink, issueEmailToken } from '../lib/emailTokens';
import { badRequest, conflict, notFound } from '../lib/errors';
import type { AppBindings } from '../lib/env';
import { toAccount } from './auth';

const tokenBody = z.object({ token: z.string().min(8) });
const forgotBody = z.object({ email: z.string() });
const resetBody = z.object({ token: z.string().min(8), password: z.string() });

const byEmail = (email: string) => sql`lower(${users.email}) = ${normaliseEmail(email)}`;

const scheme = (env: { INVITE_LINK_SCHEME?: string }) => env.INVITE_LINK_SCHEME ?? 'scheduler';

/** Delivery is best effort: a link that cannot be sent must not fail the call. */
async function deliver(action: Promise<void>): Promise<boolean> {
  try {
    await action;
    return true;
  } catch (error) {
    console.error('email delivery failed', error);
    return false;
  }
}

async function sendVerification(db: Database, env: AppBindings['Bindings'], userId: string, email: string) {
  const { token } = await issueEmailToken(db, userId, 'verify');
  const link = emailLink(scheme(env), 'verify', token);
  const sent = await deliver(senderFor(env).sendVerification({ to: email, link }));
  return { link, sent: sent && Boolean(env.RESEND_API_KEY) };
}

export const emailRoutes = new Hono<AppBindings>()
  /** Asks for the confirmation message again, or a first one. */
  .post('/verify/send', requireAuth, async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(eq(users.id, c.get('user').id)).limit(1);

    if (!user?.email) throw badRequest('This account has no address to confirm');
    if (user.emailVerified) throw conflict('That address is already confirmed');

    const { sent } = await sendVerification(db, c.env, user.id, user.email);
    return c.json({ sent });
  })

  .post('/verify', async (c) => {
    const body = tokenBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('A confirmation token is required');

    const db = createDb(c.env.DATABASE_URL);
    const claimed = await claimEmailToken(db, body.data.token, 'verify');
    if (!claimed) throw conflict('That link has expired or was already used');

    const [updated] = await db
      .update(users)
      .set({ emailVerified: true, updatedAt: new Date() })
      .where(eq(users.id, claimed.userId))
      .returning();

    if (!updated) throw notFound('User not found');
    return c.json(toAccount(updated));
  })

  /**
   * Always answers the same way. Saying whether an address has an account would
   * turn this into a way of finding out who is registered here.
   */
  .post('/password/forgot', async (c) => {
    const body = forgotBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('An email address is required');

    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(byEmail(body.data.email)).limit(1);

    // Only an account that has a password can have one reset; the rest sign in
    // through Apple or Google and have nothing to change.
    if (user?.email && user.passwordHash) {
      const { token } = await issueEmailToken(db, user.id, 'reset');
      await deliver(
        senderFor(c.env).sendPasswordReset({
          to: user.email,
          link: emailLink(scheme(c.env), 'reset', token),
        }),
      );
    }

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
      return c.json({ error: 'That password will not do', fields: errors }, 400);
    }

    const db = createDb(c.env.DATABASE_URL);
    const claimed = await claimEmailToken(db, body.data.token, 'reset');
    if (!claimed) throw conflict('That link has expired or was already used');

    const now = new Date();
    await db
      .update(users)
      .set({ passwordHash: await hashPassword(body.data.password), updatedAt: now })
      .where(eq(users.id, claimed.userId));

    // Whoever prompted this may already be signed in somewhere; changing the
    // password has to end those sessions too.
    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, claimed.userId), isNull(sessions.revokedAt)));

    return c.body(null, 204);
  });

export { sendVerification };
