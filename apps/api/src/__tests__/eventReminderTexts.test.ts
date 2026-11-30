import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { appConfig } from '../db/schema';
import app from '../index';
import { EVENT_REMINDER_DEFAULT, EVENT_REMINDER_KEY } from '../lib/eventReminderTexts';
import { call, db, env, makeUser, stubServices } from './support/adminApi';

afterEach(() => vi.unstubAllGlobals());
beforeEach(async () => {
  await db.delete(appConfig).where(eq(appConfig.key, EVENT_REMINDER_KEY));
});

async function readAsApp(userId: string) {
  const token = await signAccessToken(env.JWT_SECRET, { sub: userId });
  const response = await app.request('/v1/config', { headers: { Authorization: `Bearer ${token}` } }, env);
  return (await response.json()) as { eventReminder: unknown };
}

const save = (email: string, body: unknown) =>
  call('/config/event-reminder', email, { method: 'PUT', body: JSON.stringify(body) });

describe('the event reminder texts', () => {
  it('leave the app its own words until the admin sets some', async () => {
    const person = await makeUser();
    expect((await readAsApp(person.id)).eventReminder).toEqual(EVENT_REMINDER_DEFAULT);
  });

  it('reach the app as the admin saved them, a language left out staying empty', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();
    const saved = await save(admin.email, {
      ...EVENT_REMINDER_DEFAULT,
      title: { en: '⏰ {title}', cs: '⏰ {title}' },
      next: { cs: '👉 Další: {next} · {time}' },
    });
    expect(saved.status).toBe(200);
    expect((await readAsApp(person.id)).eventReminder).toMatchObject({
      title: { en: '⏰ {title}', cs: '⏰ {title}', pl: '' },
      next: { en: '', cs: '👉 Další: {next} · {time}', pl: '' },
    });
  });

  it('refuse a text too long for a notification', async () => {
    stubServices();
    const admin = await makeUser('admin');
    expect((await save(admin.email, { ...EVENT_REMINDER_DEFAULT, title: { en: 'x'.repeat(121) } })).status).toBe(400);
  });

  it('cannot be changed by someone who is not an admin', async () => {
    stubServices();
    const person = await makeUser();
    expect((await save(person.email, EVENT_REMINDER_DEFAULT)).status).toBe(403);
  });
});
