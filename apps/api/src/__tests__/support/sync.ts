import { newId } from '@syncday/core';
import { signAccessToken } from '../../auth/tokens';
import { createDb } from '../../db/client';
import { groupMembers, groups, users } from '../../db/schema';
import app from '../../index';
import { TABLES } from '../../sync/tables';

export const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

export const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
  GOOGLE_CLIENT_IDS: 'test-google',
};

export const db = createDb(DATABASE_URL);

export interface Actor {
  id: string;
  email: string;
  token: string;
}

export async function makeActor(firstName: string, plan: 'free' | 'pro' = 'free'): Promise<Actor> {
  const id = newId();
  const email = `${id}@example.com`;
  await db.insert(users).values({ id, email, firstName, emailVerified: true, plan });
  return { id, email, token: await signAccessToken(env.JWT_SECRET, { sub: id }) };
}

/** Empties every synced table and every group, between tests. */
export async function resetSync() {
  for (const table of Object.values(TABLES)) await db.delete(table);
  await db.delete(groupMembers);
  await db.delete(groups);
}

/** Built straight in the database, so these tests do not lean on the invite flow. */
export async function makeGroup(
  owner: Actor,
  members: { actor: Actor; role?: 'editor' | 'member' }[] = [],
  eventPolicy: 'owner' | 'editors' | 'everyone' = 'everyone',
): Promise<string> {
  const id = newId();
  await db.insert(groups).values({ id, name: 'Crew', ownerId: owner.id, eventPolicy });
  await db.insert(groupMembers).values([
    { id: newId(), groupId: id, userId: owner.id, role: 'owner' },
    ...members.map(({ actor, role }) => ({ id: newId(), groupId: id, userId: actor.id, role: role ?? 'member' })),
  ]);
  return id;
}

export const call = (path: string, actor: Actor, init: RequestInit = {}) =>
  app.request(
    path,
    {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${actor.token}`, ...init.headers },
    },
    env,
  );

export interface PushReply {
  status: number;
  applied: Record<string, number>;
  rejected: Record<string, string[]>;
}

export async function push(actor: Actor, changes: Record<string, unknown[]>): Promise<PushReply> {
  const response = await call('/v1/sync/push', actor, { method: 'POST', body: JSON.stringify({ changes }) });
  const body = (await response.json().catch(() => ({}))) as Partial<PushReply>;
  return { status: response.status, applied: body.applied ?? {}, rejected: body.rejected ?? {} };
}

type Rows = Record<string, unknown>[];

export interface PullReply {
  cursor: string;
  hasMore: boolean;
  groupIds: string[];
  changes: Record<string, Rows | undefined>;
}

export async function pull(actor: Actor, since?: string): Promise<PullReply> {
  const query = since ? `?since=${encodeURIComponent(since)}` : '';
  return (await (await call(`/v1/sync/pull${query}`, actor)).json()) as PullReply;
}

export async function pulled(actor: Actor, table: string, id: string) {
  return (await pull(actor)).changes[table]?.find((row) => row.id === id);
}

export const iso = (offsetMs = 0) => new Date(Date.now() + offsetMs).toISOString();

const meta = (overrides: Record<string, unknown>) => ({
  id: newId(),
  createdAt: iso(),
  updatedAt: iso(),
  deletedAt: null,
  ...overrides,
});

export const activityRow = (overrides: Record<string, unknown> = {}) =>
  meta({
    name: 'Work',
    symbol: 'laptopcomputer',
    color: 'blue',
    defaultDurationMin: 60,
    sortOrder: 0,
    isArchived: false,
    groupId: null,
    authorId: null,
    ...overrides,
  });

export const ruleRow = (overrides: Record<string, unknown> = {}) =>
  meta({
    activityId: newId(),
    title: 'Standup',
    notes: null,
    startMinute: 540,
    durationMin: 30,
    freq: 'daily',
    detailScope: 'series',
    interval: 1,
    byWeekday: null,
    byMonthDay: null,
    startDate: '2026-10-01',
    untilDate: null,
    priority: 'none',
    groupId: null,
    authorId: null,
    assigneeId: null,
    ...overrides,
  });

export const overrideRow = (ruleId: string, overrides: Record<string, unknown> = {}) =>
  meta({
    ruleId,
    occurrenceDate: '2026-10-02',
    status: 'modified',
    startMinute: 600,
    durationMin: null,
    activityId: null,
    title: null,
    notes: null,
    priority: null,
    groupId: null,
    authorId: null,
    ...overrides,
  });

export const habitRow = (overrides: Record<string, unknown> = {}) =>
  meta({
    name: 'Water',
    symbol: 'drop.fill',
    color: 'sky',
    kind: 'water',
    unit: 'ml',
    target: 2000,
    step: 250,
    byWeekday: null,
    remindEveryMin: 90,
    windowFrom: 480,
    windowTo: 1260,
    sortOrder: 0,
    isArchived: false,
    groupId: null,
    authorId: null,
    assigneeId: null,
    ...overrides,
  });

export const logRow = (habitId: string, overrides: Record<string, unknown> = {}) =>
  meta({ habitId, date: '2026-10-02', amount: 250, minute: 600, groupId: null, authorId: null, ...overrides });

export const noteRow = (groupId: string | null, overrides: Record<string, unknown> = {}) =>
  meta({ text: 'No practice on Thursday', groupId, authorId: null, ...overrides });

export const answerRow = (ruleId: string, groupId: string | null, overrides: Record<string, unknown> = {}) =>
  meta({ ruleId, occurrenceDate: '2026-10-02', answer: 'going', groupId, authorId: null, ...overrides });

export const checklistRow = (ruleId: string, overrides: Record<string, unknown> = {}) =>
  meta({ ruleId, occurrenceDate: null, text: 'Warm up', doneOn: null, sortOrder: 0, groupId: null, authorId: null, ...overrides });

export const reminderRow = (ruleId: string, overrides: Record<string, unknown> = {}) =>
  meta({ ruleId, anchor: 'start', offsetMin: -10, enabled: true, ...overrides });

export const markRow = (ruleId: string, overrides: Record<string, unknown> = {}) =>
  meta({ ruleId, occurrenceDate: '2026-10-02', outcome: 'done', ...overrides });

export const focusRow = (overrides: Record<string, unknown> = {}) =>
  meta({ activityId: null, ruleId: null, date: '2026-10-02', startedAt: iso(-1_500_000), minutes: 25, ...overrides });

export const templateRow = (overrides: Record<string, unknown> = {}) =>
  meta({
    name: 'Workday',
    items: [
      { activityId: newId(), title: 'Deep work', startMinute: 540, durationMin: 180, priority: 'high', groupId: null },
      { activityId: newId(), startMinute: 1080, durationMin: 60 },
    ],
    ...overrides,
  });

export const settingsRow = (id: string, overrides: Record<string, unknown> = {}) =>
  meta({
    id,
    themeMode: 'dark',
    accentLight: 'blue',
    accentDark: 'indigo',
    weekStart: 1,
    defaultReminders: [{ anchor: 'start', offsetMin: -5 }],
    quietHoursEnabled: false,
    quietHoursFrom: 1320,
    quietHoursTo: 480,
    briefingMinute: null,
    reviewMinute: null,
    themeId: 'default',
    ...overrides,
  });
