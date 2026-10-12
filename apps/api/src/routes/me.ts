import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { ACCOUNT_TYPES, COLOR_KEYS, PASSWORD_MAX_LENGTH, THEME_IDS } from '@syncday/core';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { userSettings, users } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { confirmIdentity } from '../auth/reauth';
import { deleteAccount } from '../lib/deleteAccount';
import { badRequest, forbidden, notFound } from '../lib/errors';
import { toAccount } from './auth';

const profilePatch = z.object({
  firstName: z.string().trim().max(80).nullable().optional(),
  lastName: z.string().trim().max(80).nullable().optional(),
  color: z.enum(COLOR_KEYS).optional(),
  accountType: z.enum(ACCOUNT_TYPES).optional(),
  /** Sent by the profile step to record that it has been through. */
  onboarded: z.literal(true).optional(),
});

/** Proof that the person deleting the account is its owner, not whoever holds a token for it. */
const deleteBody = z.object({
  password: z.string().max(PASSWORD_MAX_LENGTH).optional(),
  appleAuthorizationCode: z.string().max(2048).optional(),
});

const settingsPatch = z.object({
  themeMode: z.enum(['system', 'light', 'dark']).optional(),
  accentLight: z.enum(COLOR_KEYS).optional(),
  accentDark: z.enum(COLOR_KEYS).optional(),
  weekStart: z.number().int().min(0).max(6).optional(),
  quietHoursEnabled: z.boolean().optional(),
  quietHoursFrom: z.number().int().min(0).max(1439).optional(),
  quietHoursTo: z.number().int().min(0).max(1439).optional(),
  briefingMinute: z.number().int().min(0).max(1439).nullable().optional(),
  reviewMinute: z.number().int().min(0).max(1439).nullable().optional(),
  themeId: z.enum(THEME_IDS).optional(),
});

export const meRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .get('/', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(eq(users.id, c.get('user').id)).limit(1);
    if (!user) throw notFound('User not found');

    return c.json(toAccount(user));
  })

  .patch('/', async (c) => {
    const body = profilePatch.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid profile payload');

    const { onboarded, ...profile } = body.data;
    const db = createDb(c.env.DATABASE_URL);
    const [updated] = await db
      .update(users)
      .set({
        ...profile,
        ...(onboarded ? { onboardedAt: new Date() } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(users.id, c.get('user').id), isNull(users.deletedAt)))
      .returning();

    if (!updated) throw notFound('User not found');
    return c.json(toAccount(updated));
  })

  /**
   * Irreversible, so a bearer token alone is not enough: the person signs in
   * again — their password, or Sign in with Apple once more, whose fresh code
   * also lets the server revoke the app's access to their Apple ID.
   */
  .delete('/', async (c) => {
    const body = deleteBody.safeParse(await c.req.json().catch(() => ({})));
    if (!body.success) throw badRequest('Invalid confirmation');

    const db = createDb(c.env.DATABASE_URL);
    const [user] = await db.select().from(users).where(eq(users.id, c.get('user').id)).limit(1);
    if (!user || user.deletedAt) throw notFound('User not found');

    if (!(await confirmIdentity(c.env, user, body.data))) {
      throw forbidden('Sign in again to delete your account');
    }
    await deleteAccount(db, user.id, c.env.AVATARS);
    return c.body(null, 204);
  })

  .patch('/settings', async (c) => {
    const body = settingsPatch.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid settings payload');

    const db = createDb(c.env.DATABASE_URL);
    const [updated] = await db
      .update(userSettings)
      .set({ ...body.data, updatedAt: new Date(), clientUpdatedAt: new Date() } as never)
      .where(eq(userSettings.userId, c.get('user').id))
      .returning();

    if (!updated) throw notFound('Settings not found');
    return c.json(updated);
  });
