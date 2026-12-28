import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { createDb } from '../../db/client';
import { users } from '../../db/schema';
import { audited, recordAdminAction } from '../../lib/audit';
import { emptyDayNudgeSchema, readEmptyDayNudge, writeEmptyDayNudge } from '../../lib/emptyDayNudge';
import { eventReminderTextsSchema, readEventReminderTexts, writeEventReminderTexts } from '../../lib/eventReminderTexts';
import type { AppBindings } from '../../lib/env';
import { badRequest, notFound } from '../../lib/errors';
import { syncPlanFromRevenueCat } from '../../lib/planSync';
import { PROMO_DURATIONS, grantPromo, revokePromo } from '../../lib/revenuecatPromo';
import { FEEDBACK_FILTERS, listFeedback, setFeedbackStatus } from './feedback';
import { requireAdmin } from './guard';
import { listPromos } from './promos';
import { loadStats, parseRange, STAT_RANGES } from './stats';
import { MAX_SEARCH_LENGTH, USER_SORTS, listUsers, userDetail, userExists } from './users';

const promoBody = z.object({ duration: z.enum(PROMO_DURATIONS) });
const feedbackFilter = z.enum(FEEDBACK_FILTERS).catch('new');
const feedbackBody = z.object({ status: z.enum(['new', 'done']) });
const statsBody = z.object({ counted: z.boolean() });
const userSort = z.enum(USER_SORTS).catch('joined');

function revenueCatKey(key: string | undefined): string {
  if (!key) throw new HTTPException(503, { message: 'RevenueCat is not configured' });
  return key;
}

export const adminRoutes = new Hono<AppBindings>()
  .use('*', requireAdmin)

  .get('/stats', async (c) => {
    const days = parseRange(c.req.query('days'));
    if (!days) throw badRequest(`days must be one of ${STAT_RANGES.join(', ')}`);
    return c.json(await loadStats(createDb(c.env.DATABASE_URL), c.env, days));
  })

  .get('/users', async (c) => {
    const query = c.req.query('q');
    if (query && query.length > MAX_SEARCH_LENGTH) throw badRequest('That search is too long');
    const sort = userSort.parse(c.req.query('sort'));
    return c.json(await listUsers(createDb(c.env.DATABASE_URL), query, c.req.query('cursor'), sort));
  })

  /** Shows someone's email and usage, so every look is written down. */
  .get('/users/:id', async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const id = c.req.param('id');
    const detail = await userDetail(db, id);
    if (!detail) throw notFound('No such user');
    await recordAdminAction(db, { adminId: c.get('user').id, action: 'user.view', targetUserId: id });
    return c.json(detail);
  })

  .post('/users/:id/promo', async (c) => {
    const body = promoBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest(`duration must be one of ${PROMO_DURATIONS.join(', ')}`);

    const key = revenueCatKey(c.env.REVENUECAT_SECRET_KEY);
    const db = createDb(c.env.DATABASE_URL);
    const id = c.req.param('id');
    if (!(await userExists(db, id))) throw notFound('No such user');

    const { duration } = body.data;
    const entry = { adminId: c.get('user').id, action: 'promo.grant', targetUserId: id, details: { duration } };
    return c.json(
      await audited(db, entry, async () => {
        await grantPromo(key, id, duration);
        return syncPlanFromRevenueCat(db, key, id);
      }),
    );
  })

  .delete('/users/:id/promo', async (c) => {
    const key = revenueCatKey(c.env.REVENUECAT_SECRET_KEY);
    const db = createDb(c.env.DATABASE_URL);
    const id = c.req.param('id');
    if (!(await userExists(db, id, true))) throw notFound('No such user');

    const entry = { adminId: c.get('user').id, action: 'promo.revoke', targetUserId: id };
    return c.json(
      await audited(db, entry, async () => {
        await revokePromo(key, id);
        return syncPlanFromRevenueCat(db, key, id);
      }),
    );
  })

  /**
   * A tester's or reviewer's account stays, but the overview's numbers leave it
   * out; and only a tester's sandbox purchases count.
   */
  .patch('/users/:id/stats', async (c) => {
    const body = statsBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('counted must be true or false');
    const db = createDb(c.env.DATABASE_URL);
    const id = c.req.param('id');
    if (!(await userExists(db, id))) throw notFound('No such user');
    await db.update(users).set({ excludedFromStats: !body.data.counted }).where(eq(users.id, id));
    await recordAdminAction(db, { adminId: c.get('user').id, action: 'user.stats', targetUserId: id, details: body.data });
    // Whether a sandbox purchase counts follows the tester mark, so the plan is read again.
    if (c.env.REVENUECAT_SECRET_KEY) await syncPlanFromRevenueCat(db, c.env.REVENUECAT_SECRET_KEY, id).catch(() => undefined);
    return c.body(null, 204);
  })

  .get('/promos', async (c) => c.json(await listPromos(createDb(c.env.DATABASE_URL))))

  .get('/feedback', async (c) =>
    c.json(await listFeedback(createDb(c.env.DATABASE_URL), feedbackFilter.parse(c.req.query('status')))),
  )

  .get('/config/empty-day-nudge', async (c) => c.json(await readEmptyDayNudge(createDb(c.env.DATABASE_URL))))

  /** Reaches each phone the next time its app opens or syncs. */
  .put('/config/empty-day-nudge', async (c) => {
    const body = emptyDayNudgeSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Check the time, the days and every message');
    const db = createDb(c.env.DATABASE_URL);
    const adminId = c.get('user').id;
    await writeEmptyDayNudge(db, body.data, adminId);
    await recordAdminAction(db, { adminId, action: 'config.emptyDayNudge', targetUserId: null, details: body.data });
    return c.json(body.data);
  })

  .get('/config/event-reminder', async (c) => c.json(await readEventReminderTexts(createDb(c.env.DATABASE_URL))))

  /** Like the nudge, reaches each phone the next time its app opens. */
  .put('/config/event-reminder', async (c) => {
    const body = eventReminderTextsSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('Each text can be at most 120 characters');
    const db = createDb(c.env.DATABASE_URL);
    const adminId = c.get('user').id;
    await writeEventReminderTexts(db, body.data, adminId);
    await recordAdminAction(db, { adminId, action: 'config.eventReminder', targetUserId: null, details: body.data });
    return c.json(body.data);
  })

  .patch('/feedback/:id', async (c) => {
    const body = feedbackBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest('status must be new or done');
    const found = await setFeedbackStatus(createDb(c.env.DATABASE_URL), c.req.param('id'), body.data.status);
    if (!found) throw notFound('No such message');
    return c.body(null, 204);
  });
