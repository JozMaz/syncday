import { newId } from '@scheduler/core';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { activities, checklistItems, users } from '../db/schema';
import app from '../index';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/scheduler_test';

const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.scheduler',
  GOOGLE_CLIENT_IDS: 'test-google',
};

const db = createDb(DATABASE_URL);

let userId: string;
let otherUserId: string;
let token: string;
let otherToken: string;

async function makeUser(): Promise<string> {
  const id = newId();
  await db.insert(users).values({ id, email: `${id}@example.com` });
  return id;
}

function activityRow(overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    id: newId(),
    name: 'Work',
    symbol: 'laptopcomputer',
    color: 'blue',
    defaultDurationMin: 60,
    sortOrder: 0,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

const call = (path: string, init: RequestInit = {}, bearer = token) =>
  app.request(
    path,
    { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}`, ...init.headers } },
    env,
  );

const push = (rows: unknown[], bearer = token) =>
  call('/v1/sync/push', { method: 'POST', body: JSON.stringify({ changes: { activities: rows } }) }, bearer);

type Changes = Record<string, Record<string, unknown>[] | undefined> & {
  activities: Record<string, unknown>[];
};

const pull = async (since?: string, bearer = token) => {
  const response = await call(`/v1/sync/pull${since ? `?since=${encodeURIComponent(since)}` : ''}`, {}, bearer);
  return response.json() as Promise<{ cursor: string; hasMore: boolean; changes: Changes }>;
};

beforeAll(async () => {
  userId = await makeUser();
  otherUserId = await makeUser();
  token = await signAccessToken(env.JWT_SECRET, { sub: userId, plan: 'free' });
  otherToken = await signAccessToken(env.JWT_SECRET, { sub: otherUserId, plan: 'free' });
});

beforeEach(async () => {
  await db.delete(activities);
});

describe('sync round trip', () => {
  it('returns a pushed row on the next pull', async () => {
    const row = activityRow({ name: 'Deep work' });
    expect((await push([row])).status).toBe(200);

    const { changes } = await pull();
    const found = changes.activities.find((r) => r.id === row.id);
    expect(found).toMatchObject({ name: 'Deep work', color: 'blue' });
  });

  it('scopes rows to their owner', async () => {
    await push([activityRow({ name: 'Mine' })]);
    const { changes } = await pull(undefined, otherToken);
    expect(changes.activities).toEqual([]);
  });

  it('omits rows older than the cursor', async () => {
    await push([activityRow()]);
    const first = await pull();
    expect(first.changes.activities).toHaveLength(1);

    const second = await pull(first.cursor);
    expect(second.changes.activities).toEqual([]);
  });
});

describe('paging', () => {
  it('hands back a large table across several pulls without losing rows', async () => {
    const base = Date.now() - 10_000;
    const rows = Array.from({ length: 1005 }, (_, i) => ({
      ...activityRow(),
      userId,
      updatedAt: new Date(base + i),
      createdAt: new Date(base + i),
    }));
    await db.insert(activities).values(rows as never);

    const first = await pull();
    expect(first.hasMore).toBe(true);
    expect(first.changes.activities).toHaveLength(1000);

    const second = await pull(first.cursor);
    expect(second.hasMore).toBe(false);

    const seen = new Set([...first.changes.activities, ...second.changes.activities].map((r) => r.id));
    expect(seen.size).toBe(1005);
  });
});

describe('conflict handling', () => {
  it('keeps the newer write when an older one arrives late', async () => {
    const base = activityRow({ name: 'First' });
    await push([base]);

    const newer = { ...base, name: 'Newer', updatedAt: new Date(Date.now() + 60_000).toISOString() };
    await push([newer]);

    const older = { ...base, name: 'Older', updatedAt: new Date(Date.now() - 60_000).toISOString() };
    await push([older]);

    const { changes } = await pull();
    expect(changes.activities.find((r) => r.id === base.id)).toMatchObject({ name: 'Newer' });
  });

  it('replicates a tombstone rather than dropping the row', async () => {
    const base = activityRow();
    await push([base]);

    const deletedAt = new Date(Date.now() + 1000).toISOString();
    await push([{ ...base, deletedAt, updatedAt: deletedAt }]);

    const { changes } = await pull();
    const found = changes.activities.find((r) => r.id === base.id);
    expect(found?.deletedAt).not.toBeNull();
  });
});

describe('checklist items', () => {
  const pushItems = (rows: unknown[]) =>
    call('/v1/sync/push', {
      method: 'POST',
      body: JSON.stringify({ changes: { checklistItems: rows } }),
    });

  const item = (overrides: Record<string, unknown> = {}) => {
    const now = new Date().toISOString();
    return {
      id: newId(),
      ruleId: 'rule-1',
      occurrenceDate: '2026-08-24',
      text: 'Warm up',
      doneOn: null,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      ...overrides,
    };
  };

  beforeEach(async () => {
    await db.delete(checklistItems);
  });

  it('round-trips through the sync registry', async () => {
    const row = item({ text: 'Squats' });
    expect((await pushItems([row])).status).toBe(200);

    const { changes } = await pull();
    expect(changes.checklistItems?.find((r) => r.id === row.id)).toMatchObject({
      text: 'Squats',
      doneOn: null,
    });
  });

  it('keeps a later tick over an earlier one', async () => {
    const row = item();
    await pushItems([row]);
    await pushItems([
      {
        ...row,
        doneOn: '2026-08-24',
        updatedAt: new Date(Date.now() + 60_000).toISOString(),
      },
    ]);

    const { changes } = await pull();
    expect(changes.checklistItems?.find((r) => r.id === row.id)?.doneOn).toBe('2026-08-24');
  });

  it('scopes items to their owner', async () => {
    await pushItems([item()]);
    const { changes } = await pull(undefined, otherToken);
    expect(changes.checklistItems ?? []).toEqual([]);
  });
});

describe('auth', () => {
  it('rejects a missing token', async () => {
    const response = await app.request('/v1/sync/pull', {}, env);
    expect(response.status).toBe(401);
  });

  it('rejects a token signed with the wrong secret', async () => {
    const forged = await signAccessToken('wrong-secret', { sub: userId, plan: 'free' });
    expect((await pull().catch(() => null)) !== null).toBe(true);
    const response = await call('/v1/sync/pull', {}, forged);
    expect(response.status).toBe(401);
  });
});
