import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { exportPKCS8, generateKeyPair } from 'jose';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { pushTokens, sessions, users } from '../db/schema';
import type { Env } from '../lib/env';
import {
  EXPIRE_AFTER_MS,
  MAX_REMINDERS,
  STALE_AFTER_MS,
  nextAlarm,
  splitDue,
  type Reminder,
  type ReminderPlan,
} from '../reminders/plan';
import { sendReminders } from '../reminders/send';
import app from '../index';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';
const JWT_SECRET = 'test-secret';
const db = createDb(DATABASE_URL);

let apnsEnv: { APNS_KEY: string; APNS_KEY_ID: string; APNS_TEAM_ID: string };

beforeAll(async () => {
  const { privateKey } = await generateKeyPair('ES256', { extractable: true });
  apnsEnv = { APNS_KEY: await exportPKCS8(privateKey), APNS_KEY_ID: 'KEY123', APNS_TEAM_ID: 'TEAM456' };
});

const reminder = (overrides: Partial<Reminder> = {}): Reminder => ({
  fireAt: Date.now() + 60_000,
  slot: 'events',
  thread: 'event',
  title: 'Lunch',
  body: 'Starting now · 12:00',
  data: { kind: 'event', ruleId: 'r1' },
  ...overrides,
});

const deviceToken = () => (newId() + newId()).replace(/-/g, '').slice(0, 64);

interface Device {
  userId: string;
  deviceId: string;
  token: string;
  accessToken: string;
}

/** An account signed in on a phone that registered for push. */
async function signedInDevice(): Promise<Device> {
  const userId = newId();
  const deviceId = newId();
  const token = deviceToken();
  await db.insert(users).values({ id: userId, email: `${userId}@example.com` });
  await db.insert(sessions).values({
    id: newId(),
    userId,
    tokenHash: newId(),
    familyId: newId(),
    deviceId,
    expiresAt: new Date(Date.now() + 86_400_000),
  });
  await db.insert(pushTokens).values({ id: newId(), userId, token, platform: 'ios' });
  return { userId, deviceId, token, accessToken: await signAccessToken(JWT_SECRET, { sub: userId }) };
}

const signOut = (device: Device) =>
  db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, device.userId));

const planFor = (device: Device, reminders: Reminder[]): ReminderPlan => ({
  userId: device.userId,
  deviceId: device.deviceId,
  token: device.token,
  reminders,
});

/** Stands in for the Durable Object namespace, keeping what each queue was given. */
function queues() {
  const plans = new Map<string, ReminderPlan>();
  const namespace = {
    idFromName: (name: string) => name,
    get: (id: string) => ({
      replace: async (plan: ReminderPlan) => {
        plans.set(id, plan);
      },
    }),
  } as unknown as NonNullable<Env['REMINDERS']>;
  return { namespace, plans };
}

interface ApnsCall {
  token: string;
  headers: Record<string, string>;
  payload: { aps: Record<string, unknown> } & Record<string, unknown>;
}

function apns(status = 200, reason?: string) {
  const calls: ApnsCall[] = [];
  const fetcher = vi.fn(async (url: unknown, init?: RequestInit) => {
    calls.push({
      token: new URL(String(url)).pathname.split('/').pop()!,
      headers: init!.headers as Record<string, string>,
      payload: JSON.parse(init!.body as string),
    });
    return status === 200 ? new Response(null, { status }) : Response.json({ reason }, { status });
  });
  return { fetcher, calls };
}

beforeEach(async () => {
  await db.delete(pushTokens);
});

describe('which reminders an alarm sends', () => {
  const now = 1_800_000_000_000;

  it('sends what is due and keeps the rest for later', () => {
    const due = reminder({ fireAt: now });
    const later = reminder({ fireAt: now + 60_000 });
    expect(splitDue([later, due], now)).toEqual({ due: [due], later: [later] });
  });

  it('sends only the newest in a slot, since it would replace the others anyway', () => {
    const older = reminder({ fireAt: now - 120_000, title: 'Work' });
    const newer = reminder({ fireAt: now - 60_000, title: 'Lunch' });
    const water = reminder({ fireAt: now - 90_000, slot: 'habit:h1', thread: 'habit', title: 'Water' });
    const { due } = splitDue([newer, water, older], now);
    expect(due.map((item) => `${item.slot} ${item.title}`).sort()).toEqual(['events Lunch', 'habit:h1 Water']);
  });

  it('drops ones too late to be worth showing', () => {
    const stale = reminder({ fireAt: now - STALE_AFTER_MS - 1 });
    expect(splitDue([stale], now)).toEqual({ due: [], later: [] });
  });

  it('wakes next for the earliest one left', () => {
    expect(nextAlarm([reminder({ fireAt: now + 5 }), reminder({ fireAt: now + 2 })])).toBe(now + 2);
    expect(nextAlarm([])).toBeNull();
  });
});

describe('sending a reminder', () => {
  it('goes under its slot as the collapse id, so the phone replaces the last one', async () => {
    const device = await signedInDevice();
    const item = reminder({ category: 'habit.log.250.ml', slot: 'habit:h1', thread: 'habit' });
    const { fetcher, calls } = apns();

    expect(await sendReminders(db, apnsEnv, planFor(device, [item]), [item], fetcher)).toBe('continue');

    expect(calls).toHaveLength(1);
    expect(calls[0]!.token).toBe(device.token);
    expect(calls[0]!.headers).toMatchObject({
      'apns-collapse-id': 'habit:h1',
      'apns-expiration': String(Math.floor((item.fireAt + EXPIRE_AFTER_MS) / 1000)),
      'apns-push-type': 'alert',
    });
    expect(calls[0]!.payload).toMatchObject({
      kind: 'event',
      ruleId: 'r1',
      slot: 'habit:h1',
      aps: {
        alert: { title: 'Lunch', body: 'Starting now · 12:00' },
        'thread-id': 'habit',
        category: 'habit.log.250.ml',
      },
    });
  });

  it('stops once the app was signed out on the device', async () => {
    const device = await signedInDevice();
    await signOut(device);
    const { fetcher, calls } = apns();

    expect(await sendReminders(db, apnsEnv, planFor(device, [reminder()]), [reminder()], fetcher)).toBe('stop');
    expect(calls).toHaveLength(0);
  });

  it('stops once the token moved to another account', async () => {
    const device = await signedInDevice();
    const other = await signedInDevice();
    await db.update(pushTokens).set({ userId: other.userId }).where(eq(pushTokens.token, device.token));
    const { fetcher, calls } = apns();

    expect(await sendReminders(db, apnsEnv, planFor(device, [reminder()]), [reminder()], fetcher)).toBe('stop');
    expect(calls).toHaveLength(0);
  });

  it('moves on when the key cannot sign, so later reminders are not held up', async () => {
    const device = await signedInDevice();
    const { fetcher, calls } = apns();
    const broken = { ...apnsEnv, APNS_KEY: 'MIGTAgEAMBMGByqGSM49' };

    expect(await sendReminders(db, broken, planFor(device, [reminder()]), [reminder()], fetcher)).toBe('continue');
    expect(calls).toHaveLength(0);
  });

  it('stops and forgets a token APNs says is gone', async () => {
    const device = await signedInDevice();
    const { fetcher } = apns(410, 'Unregistered');

    expect(await sendReminders(db, apnsEnv, planFor(device, [reminder()]), [reminder()], fetcher)).toBe('stop');
    expect(await db.select().from(pushTokens).where(eq(pushTokens.token, device.token))).toHaveLength(0);
  });
});

describe('PUT /v1/me/reminders', () => {
  const put = (device: Device, body: unknown, env: Partial<Env>) =>
    app.request(
      '/v1/me/reminders',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${device.accessToken}` },
        body: JSON.stringify(body),
      },
      { DATABASE_URL, JWT_SECRET, APPLE_CLIENT_ID: 'com.josh.Syncday', ...env },
    );

  const bodyFor = (device: Device, reminders: Reminder[] = [reminder()]) => ({
    token: device.token,
    deviceId: device.deviceId,
    reminders,
  });

  it("hands the plan to the device's own queue", async () => {
    const device = await signedInDevice();
    const item = reminder();
    const { namespace, plans } = queues();

    const response = await put(device, bodyFor(device, [item]), { ...apnsEnv, REMINDERS: namespace });

    expect(response.status).toBe(204);
    expect(plans.get(device.token)).toEqual(planFor(device, [item]));
  });

  it('refuses a device the app was signed out of, so the phone schedules them itself', async () => {
    const device = await signedInDevice();
    await signOut(device);
    const { namespace, plans } = queues();

    expect((await put(device, bodyFor(device), { ...apnsEnv, REMINDERS: namespace })).status).toBe(409);
    expect(plans.size).toBe(0);
  });

  it("refuses another account's device", async () => {
    const device = await signedInDevice();
    const stranger = await signedInDevice();
    const { namespace, plans } = queues();

    expect((await put(stranger, bodyFor(device), { ...apnsEnv, REMINDERS: namespace })).status).toBe(409);
    expect(plans.size).toBe(0);
  });

  it('answers 503 while push is not set up', async () => {
    const device = await signedInDevice();
    const { namespace } = queues();

    expect((await put(device, bodyFor(device), { REMINDERS: namespace })).status).toBe(503);
    expect((await put(device, bodyFor(device), apnsEnv)).status).toBe(503);
  });

  it('answers 503 while the APNs key cannot sign, so the phone schedules them itself', async () => {
    const device = await signedInDevice();
    const { namespace, plans } = queues();
    const env = { ...apnsEnv, APNS_KEY: 'MIGTAgEAMBMGByqGSM49', REMINDERS: namespace };

    expect((await put(device, bodyFor(device), env)).status).toBe(503);
    expect(plans.size).toBe(0);
  });

  it('takes a key pasted with escaped newlines and spaces around it', async () => {
    const device = await signedInDevice();
    const { namespace, plans } = queues();
    const pasted = ` ${apnsEnv.APNS_KEY.replace(/\n/g, '\\n')} `;

    expect((await put(device, bodyFor(device), { ...apnsEnv, APNS_KEY: pasted, REMINDERS: namespace })).status).toBe(204);
    expect(plans.size).toBe(1);
  });

  it('refuses a malformed plan', async () => {
    const device = await signedInDevice();
    const { namespace } = queues();
    const env = { ...apnsEnv, REMINDERS: namespace };

    expect((await put(device, bodyFor(device, [reminder({ slot: 'two words' })]), env)).status).toBe(400);
    const tooMany = Array.from({ length: MAX_REMINDERS + 1 }, () => reminder());
    expect((await put(device, bodyFor(device, tooMany), env)).status).toBe(400);
  });
});
