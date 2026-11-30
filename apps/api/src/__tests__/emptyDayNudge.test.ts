import { and, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { adminAudit, appConfig } from '../db/schema';
import app from '../index';
import { EMPTY_DAY_NUDGE_DEFAULT, EMPTY_DAY_NUDGE_KEY, type EmptyDayNudge } from '../lib/emptyDayNudge';
import { call, db, env, makeUser, stubServices } from './support/adminApi';

afterEach(() => vi.unstubAllGlobals());
beforeEach(async () => {
  await db.delete(appConfig).where(eq(appConfig.key, EMPTY_DAY_NUDGE_KEY));
});

async function readAsApp(userId: string) {
  const token = await signAccessToken(env.JWT_SECRET, { sub: userId });
  return app.request('/v1/config', { headers: { Authorization: `Bearer ${token}` } }, env);
}

const save = (email: string, body: unknown) =>
  call('/config/empty-day-nudge', email, { method: 'PUT', body: JSON.stringify(body) });

const changed: EmptyDayNudge = {
  enabled: true,
  minute: 7 * 60 + 30,
  weekdays: 0b0111110,
  messages: [{ title: { en: 'Rise and plan 🌅', cs: 'Vstávat a plánovat 🌅', pl: '' }, body: { en: 'Two minutes.', cs: 'Dvě minuty.', pl: '' } }],
};

describe('the empty day nudge', () => {
  it('gives the app the default until the admin sets one', async () => {
    const person = await makeUser();
    const response = await readAsApp(person.id);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ emptyDayNudge: EMPTY_DAY_NUDGE_DEFAULT });
  });

  it('is not given to someone who is not signed in', async () => {
    const response = await app.request('/v1/config', {}, env);
    expect(response.status).toBe(401);
  });

  it('reaches the app as the admin saved it, emoji and all, and is written down', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();

    const saved = await save(admin.email, changed);
    expect(saved.status).toBe(200);
    expect(await (await readAsApp(person.id)).json()).toMatchObject({ emptyDayNudge: changed });
    expect(await (await call('/config/empty-day-nudge', admin.email)).json()).toEqual(changed);

    const [entry] = await db
      .select()
      .from(adminAudit)
      .where(and(eq(adminAudit.adminId, admin.id), eq(adminAudit.action, 'config.emptyDayNudge')));
    expect(entry?.details).toMatchObject({ minute: changed.minute, weekdays: changed.weekdays });
  });

  it('fills a language left out with nothing, so the phone falls back to English', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const saved = await save(admin.email, { ...changed, messages: [{ title: { en: 'Hi' }, body: { en: 'Plan it' } }] });
    expect(await saved.json()).toMatchObject({ messages: [{ title: { en: 'Hi', cs: '', pl: '' } }] });
  });

  it('refuses a time, days or messages the phones could not use', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const broken = [
      { ...changed, minute: 1440 },
      { ...changed, weekdays: 128 },
      { ...changed, messages: [] },
      { ...changed, messages: [{ title: { en: '' }, body: { en: 'x' } }] },
      { ...changed, messages: [{ title: { en: 'x'.repeat(81) }, body: { en: 'x' } }] },
      { ...changed, messages: Array.from({ length: 11 }, () => changed.messages[0]) },
    ];
    for (const body of broken) expect((await save(admin.email, body)).status).toBe(400);
    expect(await (await call('/config/empty-day-nudge', admin.email)).json()).toEqual(EMPTY_DAY_NUDGE_DEFAULT);
  });

  it('cannot be changed by someone who is not an admin', async () => {
    stubServices();
    const person = await makeUser();
    expect((await save(person.email, changed)).status).toBe(403);
  });
});
