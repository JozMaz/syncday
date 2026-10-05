import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { ACCOUNT_TYPES, COLOR_KEYS, THEME_IDS } from '@syncday/core';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { userSettings, users } from '../db/schema';
import type { AppBindings } from '../lib/env';
import { deleteAccount } from '../lib/deleteAccount';
import { badRequest, notFound } from '../lib/errors';
import { toAccount } from './auth';

const profilePatch = z.object({
  firstName: z.string().trim().max(80).nullable().optional(),
  lastName: z.string().trim().max(80).nullable().optional(),
  color: z.enum(COLOR_KEYS).optional(),
  accountType: z.enum(ACCOUNT_TYPES).optional(),
  /** Sent by the profile step to record that it has been through. */
  onboarded: z.literal(true).optional(),
});

const settingsPatch = z.object({
  themeMode: z.enum(['system', 'light', 'dark']).optional(),
  accentLight: z.string().optional(),
  accentDark: z.string().optional(),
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
      .where(eq(users.id, c.get('user').id))
      .returning();

    if (!updated) throw notFound('User not found');
    return c.json(toAccount(updated));
  })

  /** Irreversible. The app asks for confirmation; the server takes the request as meant. */
  .delete('/', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const deleted = await deleteAccount(db, c.get('user').id, c.env.AVATARS);
    if (!deleted) throw notFound('User not found');
    return c.body(null, 204);
  })

  .patch('/settings', async (c) => {
    const body = settingsPatch.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid settings payload');

    const db = createDb(c.env.DATABASE_URL);
    const [updated] = await db
      .update(userSettings)
      .set({ ...body.data, updatedAt: new Date() } as never)
      .where(eq(userSettings.userId, c.get('user').id))
      .returning();

    if (!updated) throw notFound('Settings not found');
    return c.json(updated);
  });
