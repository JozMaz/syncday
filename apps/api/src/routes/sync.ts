import { Hono } from 'hono';
import { z } from 'zod';
import { requireAuth } from '../auth/middleware';
import { createDb } from '../db/client';
import { inBackground } from '../lib/background';
import type { AppBindings } from '../lib/env';
import { deviceFrom } from '../lib/deviceInfo';
import { badRequest, payloadTooLarge } from '../lib/errors';
import { markSeen } from '../lib/lastSeen';
import { loadMembership } from '../lib/membership';
import { notifyNewShared } from '../lib/syncNotices';
import { pullChanges } from '../sync/pull';
import { MAX_PUSH_ROWS, countRows, pushChanges } from '../sync/push';
import { lagged, parseSince } from '../sync/timestamps';

const pushBody = z.object({
  changes: z.record(z.string(), z.array(z.unknown())),
  clientId: z.string().optional(),
});

export const syncRoutes = new Hono<AppBindings>()
  .use('*', requireAuth)

  .get('/pull', async (c) => {
    const since = parseSince(c.req.query('since'), new Date());
    if (!since) throw badRequest('since must be an ISO timestamp');

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const membership = await loadMembership(db, userId);
    await markSeen(db, userId, deviceFrom(c.req.raw.headers));

    return c.json(await pullChanges(db, userId, membership, since));
  })

  .post('/push', async (c) => {
    const body = pushBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('changes payload is malformed');
    if (countRows(body.data.changes) > MAX_PUSH_ROWS) {
      throw payloadTooLarge(`A push carries at most ${MAX_PUSH_ROWS} rows`);
    }

    const db = createDb(c.env.DATABASE_URL);
    const userId = c.get('user').id;
    const { applied, rejected, created } = await pushChanges(db, userId, body.data.changes);

    inBackground(c, notifyNewShared(db, c.env, userId, created));
    return c.json({ cursor: lagged(new Date()).toISOString(), applied, rejected });
  });
