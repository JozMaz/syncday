import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { HTTPException } from 'hono/http-exception';
import type { AppBindings } from './lib/env';
import { checkHealth } from './lib/health';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { avatarRoutes } from './routes/avatars';
import { emailRoutes } from './routes/emails';
import { groupRoutes } from './routes/groups';
import { inviteRoutes } from './routes/invites';
import { meRoutes } from './routes/me';
import { pushTokenRoutes } from './routes/pushTokens';
import { scheduleRoutes } from './routes/schedule';
import { syncRoutes } from './routes/sync';
import { teamRoutes } from './routes/team';
import { webhookRoutes } from './routes/webhooks';

const app = new Hono<AppBindings>();

app.use('*', logger());
app.use('/v1/*', cors());

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    const code = (error.cause as { code?: string } | undefined)?.code;
    return c.json(code ? { error: error.message, code } : { error: error.message }, error.status);
  }
  console.error(error);
  return c.json({ error: 'Internal error' }, 500);
});

app.get('/v1/health', async (c) =>
  c.json({ ok: true, ...(await checkHealth(c.env.DATABASE_URL)), time: new Date().toISOString() }),
);

app.route('/v1/auth', authRoutes);
app.route('/v1/auth', emailRoutes);
app.route('/v1/sync', syncRoutes);
app.route('/v1/me', meRoutes);
app.route('/v1/me', pushTokenRoutes);
app.route('/v1/groups', groupRoutes);
app.route('/v1/groups', teamRoutes);
app.route('/v1/invites', inviteRoutes);
app.route('/v1', avatarRoutes);
app.route('/v1', scheduleRoutes);
app.route('/v1/webhooks', webhookRoutes);
app.route('/v1/admin', adminRoutes);

app.notFound((c) => c.json({ error: 'Not found' }, 404));

export default app;
export type AppType = typeof app;
