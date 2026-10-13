import { MAX_EMAIL_LENGTH, PASSWORD_MAX_LENGTH, hasErrors, isEmail, normaliseEmail, validateNewPassword } from '@syncday/core';
import { and, eq, isNull, ne } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { hashPassword } from '../auth/password';
import { confirmIdentity } from '../auth/reauth';
import { createDb, type Database } from '../db/client';
import { emailTokens, pushTokens, sessions, users } from '../db/schema';
import { appLink } from '../http/links';
import { inBackground } from '../lib/background';
import { senderFor } from '../lib/email';
import { claimEmailToken, issueEmailToken } from '../lib/emailTokens';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors';
import type { AppBindings } from '../lib/env';
import { langOf, type Lang } from '../lib/i18n/lang';
import { translate, translateFields } from '../lib/i18n/messages';
import { byEmail } from '../lib/users';
import { toAccount } from './auth';

const token = z.string().min(8).max(128);
const tokenBody = z.object({ token });
const forgotBody = z.object({ email: z.string().max(MAX_EMAIL_LENGTH) });
const resetBody = z.object({ token, password: z.string().max(PASSWORD_MAX_LENGTH) });
const changeBody = z.object({
  email: z.string().max(MAX_EMAIL_LENGTH),
  password: z.string().max(PASSWORD_MAX_LENGTH).optional(),
  appleAuthorizationCode: z.string().max(2048).optional(),
});

const takenMessage = 'That email already has a Syncday account';

/** The address index refusing a duplicate that slipped past the check before it. */
const isDuplicate = (error: unknown) =>
  [error, (error as { cause?: unknown })?.cause].some((e) => (e as { code?: string })?.code === '23505');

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
  lang: Lang,
) {
  const issued = await issueEmailToken(db, userId, 'verify');
  if (!issued) return { sent: false, limited: true };
  const link = appLink(origin, 'verify', issued.token);
  const sent = await deliver(senderFor(env, lang).sendVerification({ to: email, link }));
  return { sent: sent && Boolean(env.RESEND_API_KEY), limited: false };
}

async function sendReset(
  db: Database,
  env: AppBindings['Bindings'],
  origin: string,
  address: string,
  lang: Lang,
) {
  const [user] = await db.select().from(users).where(byEmail(address)).limit(1);
  // Only an account that has a password can have one reset; the rest sign in
  // through Apple and have nothing to change.
  if (!user?.email || !user.passwordHash || user.deletedAt) return;
  const issued = await issueEmailToken(db, user.id, 'reset');
  if (!issued) return;
  await deliver(
    senderFor(env, lang).sendPasswordReset({ to: user.email, link: appLink(origin, 'reset', issued.token) }),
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
      langOf(c),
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
   * The new address only takes over once a link sent to it is opened, so a
   * typo cannot lock anyone out; and the password or Apple is asked for first,
   * so an unlocked phone is not enough to move an account to another inbox.
   */
  .post('/email/change', requireAuth, async (c) => {
    const body = changeBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('An email address is required');
    const address = normaliseEmail(body.data.email);
    if (!isEmail(address)) throw badRequest('Enter a valid email address');

    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(eq(users.id, c.get('user').id)).limit(1);
    if (!user || user.deletedAt) throw notFound('User not found');
    if (!(await confirmIdentity(c.env, user, body.data, { revokeApple: false }))) {
      throw forbidden("Confirm it's you to change your email");
    }
    if (user.email && normaliseEmail(user.email) === address) throw conflict("That's already your email");

    const [taken] = await db.select({ id: users.id }).from(users).where(byEmail(address)).limit(1);
    if (taken) throw conflict(takenMessage);

    const issued = await issueEmailToken(db, user.id, 'email', new Date(), address);
    if (!issued) throw conflict('A link was sent a moment ago. Check your inbox, or try again in an hour.');
    const link = appLink(new URL(c.req.url).origin, 'email', issued.token);
    const sent = await deliver(senderFor(c.env, langOf(c)).sendEmailChange({ to: address, link }));
    return c.json({ sent: sent && Boolean(c.env.RESEND_API_KEY) });
  })

  /** Like confirming an address, only the account that asked can open the link. */
  .post('/email/confirm', requireAuth, async (c) => {
    const body = tokenBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('A confirmation token is required');

    const db = createDb(c.env.DATABASE_URL);
    const claimed = await claimEmailToken(db, body.data.token, 'email', c.get('user').id);
    if (!claimed?.newEmail) throw conflict('That link has expired, was already used, or belongs to another account');
    const newEmail = claimed.newEmail;

    const [before] = await db.select().from(users).where(eq(users.id, claimed.userId)).limit(1);
    if (!before || before.deletedAt) throw notFound('User not found');
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(byEmail(newEmail), ne(users.id, before.id)))
      .limit(1);
    if (taken) throw conflict(takenMessage);

    const now = new Date();
    const updated = await db
      .update(users)
      .set({ email: newEmail, emailVerified: true, updatedAt: now })
      .where(eq(users.id, before.id))
      .returning()
      .catch((error: unknown) => {
        if (isDuplicate(error)) throw conflict(takenMessage);
        throw error;
      });
    // A confirmation link still out for the old address has nothing left to confirm.
    await db
      .update(emailTokens)
      .set({ usedAt: now })
      .where(and(eq(emailTokens.userId, before.id), eq(emailTokens.kind, 'verify'), isNull(emailTokens.usedAt)));

    // Only an address that was confirmed is known to be theirs; an unconfirmed
    // one may be the very typo being fixed, and a stranger's inbox.
    if (before.email && before.emailVerified) {
      const notice = deliver(senderFor(c.env, langOf(c)).sendEmailChanged({ to: before.email, newEmail }));
      if (!inBackground(c, notice)) await notice;
    }
    return c.json(toAccount(updated[0]!));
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
    const work = sendReset(db, c.env, new URL(c.req.url).origin, body.data.email, langOf(c)).catch(() => undefined);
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
      const lang = langOf(c);
      return c.json({ error: translate('Choose a different password', lang), fields: translateFields(errors, lang) }, 400);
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
