import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { requireAuth } from '../../auth/middleware';
import { createDb } from '../../db/client';
import { recordAdminAction } from '../../lib/audit';
import type { AppBindings } from '../../lib/env';
import { badRequest, notFound } from '../../lib/errors';
import { syncPlanFromRevenueCat } from '../../lib/planSync';
import { PROMO_DURATIONS, grantPromo, revokePromo } from '../../lib/revenuecatPromo';
import { requireAccess, requireAdmin } from './guard';
import { listPromos } from './promos';
import { loadStats } from './stats';
import { listUsers, userDetail } from './users';

const promoBody = z.object({ duration: z.enum(PROMO_DURATIONS) });

function revenueCatKey(key: string | undefined): string {
  if (!key) throw new HTTPException(503, { message: 'RevenueCat is not configured' });
  return key;
}

export const adminRoutes = new Hono<AppBindings>()
  .use('*', requireAccess, requireAuth, requireAdmin)

  .get('/stats', async (c) => c.json(await loadStats(createDb(c.env.DATABASE_URL), c.env)))

  .get('/users', async (c) =>
    c.json(await listUsers(createDb(c.env.DATABASE_URL), c.req.query('q'), c.req.query('cursor'))),
  )

  .get('/users/:id', async (c) => {
    const detail = await userDetail(createDb(c.env.DATABASE_URL), c.req.param('id'));
    if (!detail) throw notFound('No such user');
    return c.json(detail);
  })

  .post('/users/:id/promo', async (c) => {
    const body = promoBody.safeParse(await c.req.json().catch(() => null));
    if (!body.success) throw badRequest(`duration must be one of ${PROMO_DURATIONS.join(', ')}`);

    const key = revenueCatKey(c.env.REVENUECAT_SECRET_KEY);
    const db = createDb(c.env.DATABASE_URL);
    const id = c.req.param('id');
    if (!(await userDetail(db, id))) throw notFound('No such user');

    await grantPromo(key, id, body.data.duration);
    const entitlement = await syncPlanFromRevenueCat(db, key, id);
    await recordAdminAction(db, c.get('user').id, 'promo.grant', id, { duration: body.data.duration });
    return c.json(entitlement);
  })

  .delete('/users/:id/promo', async (c) => {
    const key = revenueCatKey(c.env.REVENUECAT_SECRET_KEY);
    const db = createDb(c.env.DATABASE_URL);
    const id = c.req.param('id');

    await revokePromo(key, id);
    const entitlement = await syncPlanFromRevenueCat(db, key, id);
    await recordAdminAction(db, c.get('user').id, 'promo.revoke', id);
    return c.json(entitlement);
  })

  .get('/promos', async (c) => c.json(await listPromos(createDb(c.env.DATABASE_URL))));
