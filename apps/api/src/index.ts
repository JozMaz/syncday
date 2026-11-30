import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { logger } from 'hono/logger';
import { HTTPException } from 'hono/http-exception';
import { linkRoutes } from './http/links';
import type { AppBindings } from './lib/env';
import { checkHealth } from './lib/health';
import { limitByIp } from './lib/rateLimit';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { avatarRoutes } from './routes/avatars';
import { configRoutes } from './routes/config';
import { emailRoutes } from './routes/emails';
import { feedbackRoutes } from './routes/feedback';
import { groupRoutes } from './routes/groups';
import { inviteRoutes } from './routes/invites';
import { meRoutes } from './routes/me';
import { planRoutes } from './routes/plan';
import { pushTokenRoutes } from './routes/pushTokens';
import { reminderRoutes } from './routes/reminders';
import { scheduleRoutes } from './routes/schedule';
import { syncRoutes } from './routes/sync';
import { teamRoutes } from './routes/team';
import { webhookRoutes } from './routes/webhooks';
import { langOf } from './lib/i18n/lang';
import { translate } from './lib/i18n/messages';

const app = new Hono<AppBindings>();

/** Paths only: a query string can carry an email or a search term. */
app.use('*', logger((line) => console.log(line.replace(/\?\S*/, ''))));

const capped = (maxSize: number) =>
  bodyLimit({ maxSize, onError: (c) => c.json({ error: 'That request is too large' }, 413) });
const avatarCap = capped(3 * 1024 * 1024);
const syncCap = capped(4 * 1024 * 1024);
const reminderCap = capped(256 * 1024);
const defaultCap = capped(64 * 1024);

app.use('/v1/*', (c, next) => {
  if (c.req.path === '/v1/me/avatar') return avatarCap(c, next);
  if (c.req.path.startsWith('/v1/sync')) return syncCap(c, next);
  if (c.req.path === '/v1/me/reminders') return reminderCap(c, next);
  return defaultCap(c, next);
});

/** Everything under /v1 is personal; nothing may be kept by a cache on the way or on the device. */
app.use('/v1/*', async (c, next) => {
  await next();
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
  c.header('X-Content-Type-Options', 'nosniff');
});

// Not the refresh or the sign-out: every signed-in phone refreshes four times
// an hour, and a mobile carrier puts thousands of them behind one address.
// Their token cannot be guessed, and the general limit below still covers them.
const authLimit = limitByIp((env) => env.AUTH_LIMITER, 'auth');
app.use('/v1/auth/*', (c, next) =>
  c.req.path === '/v1/auth/refresh' || c.req.path === '/v1/auth/logout' ? next() : authLimit(c, next),
);
app.use('/v1/invites/*', limitByIp((env) => env.INVITE_LIMITER, 'invites'));
app.post('/v1/groups/:id/invites', limitByIp((env) => env.INVITE_LIMITER, 'invites'));
app.put('/v1/me/avatar', limitByIp((env) => env.UPLOAD_LIMITER, 'avatar'));
app.use('/v1/*', limitByIp((env) => env.API_LIMITER, 'api'));

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    const code = (error.cause as { code?: string } | undefined)?.code;
    const message = translate(error.message, langOf(c));
    return c.json(code ? { error: message, code } : { error: message }, error.status);
  }
  // Never the error itself: a failed query's message carries its parameters,
  // which can be addresses, names or hashes.
  const cause = (error as { cause?: { code?: string; constraint_name?: string } }).cause;
  console.error(
    JSON.stringify({
      name: error.name,
      code: cause?.code,
      constraint: cause?.constraint_name,
      method: c.req.method,
      path: c.req.path,
    }),
  );
  return c.json({ error: translate('Internal error', langOf(c)) }, 500);
});

app.get('/v1/health', async (c) =>
  c.json({ ok: true, ...(await checkHealth(c.env.DATABASE_URL)), time: new Date().toISOString() }),
);

app.route('/', linkRoutes);
app.route('/v1/auth', authRoutes);
app.route('/v1/auth', emailRoutes);
app.route('/v1/sync', syncRoutes);
app.route('/v1/me', meRoutes);
app.route('/v1/me', pushTokenRoutes);
app.route('/v1/me', reminderRoutes);
app.route('/v1/me', planRoutes);
app.route('/v1/groups', groupRoutes);
app.route('/v1/groups', teamRoutes);
app.route('/v1/invites', inviteRoutes);
app.route('/v1', avatarRoutes);
app.route('/v1', scheduleRoutes);
app.route('/v1/webhooks', webhookRoutes);
app.route('/v1/feedback', feedbackRoutes);
app.route('/v1/config', configRoutes);
app.route('/v1/admin', adminRoutes);

app.notFound((c) => c.json({ error: 'Not found' }, 404));

export default app;
export type AppType = typeof app;
