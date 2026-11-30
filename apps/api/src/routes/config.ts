import { Hono } from 'hono';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { readEmptyDayNudge } from '../lib/emptyDayNudge';
import { readEventReminderTexts } from '../lib/eventReminderTexts';
import type { AppBindings } from '../lib/env';

/**
 * What the admin set for every app. The phone plans its notifications from
 * it, in its own time zone, so the server never needs to know where anyone is.
 */
export const configRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .get('/', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const [emptyDayNudge, eventReminder] = await Promise.all([readEmptyDayNudge(db), readEventReminderTexts(db)]);
    return c.json({ emptyDayNudge, eventReminder });
  });
