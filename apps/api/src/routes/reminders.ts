import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { apnsConfig, canSign } from '../lib/apns';
import type { AppBindings } from '../lib/env';
import { badRequest, conflict } from '../lib/errors';
import { stillSignedIn } from '../reminders/owner';
import { reminderPlanBody } from '../reminders/plan';

/**
 * The app hands over what its device should be reminded of, and the server
 * sends each as a push at its time. Anything but a 204 tells the app to
 * schedule them on the phone instead.
 */
export const reminderRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .put('/reminders', async (c) => {
    const body = reminderPlanBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Invalid reminders');

    const queues = c.env.REMINDERS;
    const config = apnsConfig(c.env);
    if (!queues || !config || !(await canSign(config))) {
      throw new HTTPException(503, { message: 'Reminders are not available' });
    }

    const plan = { userId: c.get('user').id, ...body.data };
    if (!(await stillSignedIn(createDb(c.env.DATABASE_URL), plan))) {
      throw conflict('This device is not registered for notifications');
    }

    await queues.get(queues.idFromName(plan.token)).replace(plan);
    return c.body(null, 204);
  });
