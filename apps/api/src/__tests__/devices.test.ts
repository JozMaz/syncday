import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { newId } from '@syncday/core';
import { groupMembers, groups, userDevices, users } from '../db/schema';
import app from '../index';
import { deleteAccount } from '../lib/deleteAccount';
import { deviceFrom } from '../lib/deviceInfo';
import { call, db, env, makeUser, stubServices } from './support/adminApi';

afterEach(() => vi.unstubAllGlobals());

const IPHONE = {
  'X-Syncday-Platform': 'ios',
  'X-Syncday-Model': 'iPhone14,5',
  'X-Syncday-OS': '26.2',
  'X-Syncday-App': '1.0.4',
  'X-Syncday-Build': '17',
};
const OLD_BUILD = { 'User-Agent': 'Syncday/16 CFNetwork/3860.100.1 Darwin/25.2.0' };

async function pull(userId: string, headers: Record<string, string> = {}) {
  const token = await signAccessToken(env.JWT_SECRET, { sub: userId });
  const response = await app.request('/v1/sync/pull', { headers: { Authorization: `Bearer ${token}`, ...headers } }, env);
  expect(response.status).toBe(200);
}

const devicesOf = (userId: string) => db.select().from(userDevices).where(eq(userDevices.userId, userId));

describe('reading the device', () => {
  it('takes what a current build says about itself', () => {
    expect(deviceFrom(new Headers(IPHONE))).toEqual({
      platform: 'ios',
      model: 'iPhone14,5',
      osVersion: '26.2',
      appVersion: '1.0.4',
      appBuild: '17',
    });
  });

  it('reads the system and build from an older iOS build', () => {
    expect(deviceFrom(new Headers(OLD_BUILD))).toEqual({
      platform: 'ios',
      model: '',
      osVersion: '26.2',
      appVersion: null,
      appBuild: '16',
    });
    const ios18 = new Headers({ 'User-Agent': 'Syncday/14 CFNetwork/1568.300.101 Darwin/24.6.0' });
    expect(deviceFrom(ios18)?.osVersion).toBe('18.6');
  });

  it('knows nothing from an agent it does not recognise or a platform it does not know', () => {
    expect(deviceFrom(new Headers({ 'User-Agent': 'okhttp/5.1.0' }))).toBeNull();
    expect(deviceFrom(new Headers({ 'X-Syncday-Platform': 'windows', 'X-Syncday-Model': 'PC' }))).toBeNull();
  });

  it('keeps only plain text of a sane length', () => {
    const device = deviceFrom(new Headers({ 'X-Syncday-Platform': 'android', 'X-Syncday-Model': `Pixel ${'9'.repeat(200)}` }));
    expect(device?.model).toHaveLength(64);
    expect(device?.osVersion).toBeNull();
  });
});

describe('recording the device on a pull', () => {
  it('keeps one row per phone and refreshes it when the system changes', async () => {
    const person = await makeUser();
    await pull(person.id, IPHONE);
    await pull(person.id, IPHONE);
    await pull(person.id, { ...IPHONE, 'X-Syncday-OS': '26.3' });
    const rows = await devicesOf(person.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ model: 'iPhone14,5', osVersion: '26.3', appVersion: '1.0.4', appBuild: '17' });
  });

  it('lists a second phone separately', async () => {
    const person = await makeUser();
    await pull(person.id, IPHONE);
    await pull(person.id, { 'X-Syncday-Platform': 'android', 'X-Syncday-Model': 'Google Pixel 8', 'X-Syncday-OS': '16' });
    expect((await devicesOf(person.id)).map((row) => row.platform).sort()).toEqual(['android', 'ios']);
  });

  it('drops the row an older build left once the update names the model', async () => {
    const person = await makeUser();
    await pull(person.id, OLD_BUILD);
    expect((await devicesOf(person.id)).map((row) => row.model)).toEqual(['']);
    await pull(person.id, IPHONE);
    expect((await devicesOf(person.id)).map((row) => row.model)).toEqual(['iPhone14,5']);
  });

  it('records nothing when the app says nothing', async () => {
    const person = await makeUser();
    await pull(person.id);
    expect(await devicesOf(person.id)).toEqual([]);
  });

  it('goes with the account', async () => {
    const person = await makeUser();
    await pull(person.id, IPHONE);
    await deleteAccount(db, person.id);
    expect(await devicesOf(person.id)).toEqual([]);
  });
});

describe('last seen to the minute', () => {
  it('moves on again once a minute has passed', async () => {
    const person = await makeUser();
    const earlier = new Date(Date.now() - 2 * 60_000);
    await db.update(users).set({ lastSeenAt: earlier }).where(eq(users.id, person.id));
    await pull(person.id);
    const [row] = await db.select({ seen: users.lastSeenAt }).from(users).where(eq(users.id, person.id));
    expect(row!.seen!.getTime()).toBeGreaterThan(Date.now() - 30_000);
  });
});

describe('devices in the admin', () => {
  it('shows the latest phone in the list and every phone in the detail', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();
    await pull(person.id, { 'X-Syncday-Platform': 'android', 'X-Syncday-Model': 'Google Pixel 8', 'X-Syncday-OS': '16' });
    await db.update(userDevices).set({ lastSeenAt: new Date(Date.now() - 3_600_000) }).where(eq(userDevices.userId, person.id));
    await pull(person.id, IPHONE);

    const list = (await (await call(`/users?q=${person.id}`, admin.email)).json()) as {
      users: { device: { model: string; osVersion: string } | null }[];
    };
    expect(list.users[0]?.device).toMatchObject({ model: 'iPhone14,5', osVersion: '26.2' });

    const detail = (await (await call(`/users/${person.id}`, admin.email)).json()) as {
      devices: { model: string }[];
    };
    expect(detail.devices.map((device) => device.model)).toEqual(['iPhone14,5', 'Google Pixel 8']);
  });

  it('counts the groups someone is in', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();
    const groupId = newId();
    await db.insert(groups).values({ id: groupId, name: 'Home', ownerId: person.id });
    await db.insert(groupMembers).values({ id: newId(), groupId, userId: person.id, role: 'owner' });

    const list = (await (await call(`/users?q=${person.id}`, admin.email)).json()) as { users: { groups: number }[] };
    expect(list.users[0]?.groups).toBe(1);
  });

  it('sorts by who used the app last, leaving out anyone never seen', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const never = await makeUser();
    const recent = await makeUser();
    await pull(recent.id, IPHONE);

    const { users: seen } = (await (await call('/users?sort=seen', admin.email)).json()) as {
      users: { id: string; lastSeenAt: string }[];
    };
    expect(seen[0]?.id).toBe(recent.id);
    expect(seen.some((user) => user.id === never.id)).toBe(false);
    const times = seen.map((user) => new Date(user.lastSeenAt).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it('counts each person by the phone they used last', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeUser();
    await pull(person.id, IPHONE);
    const stats = (await (await call('/stats', admin.email)).json()) as {
      devices: { people: number; models: Record<string, number>; systems: Record<string, number> };
    };
    expect(stats.devices.models['ios|iPhone14,5']).toBeGreaterThan(0);
    expect(stats.devices.systems['ios|26']).toBeGreaterThan(0);
  });
});
