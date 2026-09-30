import { newId } from '@scheduler/core';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import {
  activities,
  groupInvites,
  groupMembers,
  groupNotes,
  groups,
  pushTokens,
  scheduleRules,
  users,
} from '../db/schema';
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

interface Actor {
  id: string;
  email: string;
  token: string;
  device: string;
}

async function makeActor(firstName: string): Promise<Actor> {
  const id = newId();
  const email = `${id}@example.com`;
  const device = `ExponentPushToken[${id}]`;
  await db.insert(users).values({ id, email, firstName, emailVerified: true });
  await db.insert(pushTokens).values({ id: newId(), userId: id, token: device, platform: 'ios' });
  const token = await signAccessToken(env.JWT_SECRET, { sub: id, plan: 'free' });
  return { id, email, device, token };
}

/** Collects what the routes hand to waitUntil, so a test can wait for it. */
let pending: Promise<unknown>[] = [];
const executionCtx = {
  waitUntil: (work: Promise<unknown>) => void pending.push(work),
  passThroughOnException: () => {},
  props: {},
} as unknown as ExecutionContext;

async function drain() {
  while (pending.length > 0) {
    const batch = pending;
    pending = [];
    await Promise.all(batch);
  }
}

interface Sent {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

let sent: Sent[] = [];

const post = (path: string, actor: Actor, body?: unknown) =>
  app.request(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${actor.token}` },
      body: body ? JSON.stringify(body) : undefined,
    },
    env,
    executionCtx,
  );

async function sharedGroup(name = 'Family') {
  const created = await post('/v1/groups', owner, { name });
  const { group } = (await created.json()) as { group: { id: string } };
  const invited = await post(`/v1/groups/${group.id}/invites`, owner, { email: member.email });
  const { link } = (await invited.json()) as { link: string };
  await post('/v1/invites/accept', member, { token: link.split('/').pop() });
  await drain();
  sent = [];
  return group.id;
}

function ruleRow(overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    id: newId(),
    activityId: 'activity-1',
    title: 'Standup',
    notes: null,
    startMinute: 540,
    durationMin: 30,
    freq: 'none',
    detailScope: 'series',
    interval: 1,
    byWeekday: null,
    byMonthDay: null,
    startDate: '2026-08-25',
    untilDate: null,
    groupId: null,
    authorId: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

async function push(actor: Actor, changes: Record<string, unknown[]>) {
  const response = await post('/v1/sync/push', actor, { changes });
  expect(response.status).toBe(200);
  await drain();
}

let owner: Actor;
let member: Actor;

beforeAll(async () => {
  owner = await makeActor('Owner');
  member = await makeActor('Member');
});

beforeEach(async () => {
  pending = [];
  sent = [];
  await db.delete(scheduleRules);
  await db.delete(groupNotes);
  await db.delete(activities);
  await db.delete(groupInvites);
  await db.delete(groupMembers);
  await db.delete(groups);

  vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    const messages = JSON.parse(init!.body as string) as Sent[];
    sent.push(...messages);
    return Response.json({ data: messages.map(() => ({ status: 'ok', id: newId() })) });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('new shared events', () => {
  it('reach the other members but not the author', async () => {
    const groupId = await sharedGroup();
    const rule = ruleRow({ groupId });

    await push(owner, { scheduleRules: [rule] });

    expect(sent).toEqual([
      expect.objectContaining({
        to: member.device,
        title: 'Family',
        body: 'Owner added Standup',
        data: { type: 'event', groupId, ruleId: rule.id },
      }),
    ]);
  });

  it('stay quiet for an edit', async () => {
    const groupId = await sharedGroup();
    const rule = ruleRow({ groupId });
    await push(owner, { scheduleRules: [rule] });
    sent = [];

    const later = new Date(Date.now() + 1000).toISOString();
    await push(owner, { scheduleRules: [{ ...rule, title: 'Retro', updatedAt: later }] });

    expect(sent).toEqual([]);
  });

  it('stay quiet for a personal event or one created already deleted', async () => {
    const groupId = await sharedGroup();
    const now = new Date().toISOString();

    await push(owner, {
      scheduleRules: [ruleRow(), ruleRow({ groupId, deletedAt: now })],
    });

    expect(sent).toEqual([]);
  });

  it('fall back to the activity name when the event has no title', async () => {
    const groupId = await sharedGroup();
    const now = new Date().toISOString();
    const activity = {
      id: newId(),
      name: 'Swimming',
      symbol: 'figure.pool.swim',
      color: 'blue',
      defaultDurationMin: 60,
      sortOrder: 0,
      isArchived: false,
      groupId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    await push(member, {
      activities: [activity],
      scheduleRules: [ruleRow({ groupId, activityId: activity.id, title: null })],
    });

    expect(sent).toEqual([
      expect.objectContaining({ to: owner.device, body: 'Member added Swimming' }),
    ]);
  });
});

describe('new group notes', () => {
  it('reach the group, clipped to a notification-sized line', async () => {
    const groupId = await sharedGroup();
    const now = new Date().toISOString();

    const note = { id: newId(), text: 'x'.repeat(300), groupId, createdAt: now, updatedAt: now };

    await push(owner, { groupNotes: [{ ...note, deletedAt: null }] });

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: member.device, data: { type: 'note', groupId } });
    expect(sent[0]!.body.startsWith('Owner: xxx')).toBe(true);
    expect(sent[0]!.body.length).toBeLessThanOrEqual('Owner: '.length + 120);
  });
});

describe('invitations', () => {
  it('tell an existing account it has been invited', async () => {
    const created = await post('/v1/groups', owner, { name: 'Book club' });
    const { group } = (await created.json()) as { group: { id: string } };
    await drain();
    sent = [];

    await post(`/v1/groups/${group.id}/invites`, owner, { email: member.email.toUpperCase() });
    await drain();

    expect(sent).toEqual([
      expect.objectContaining({
        to: member.device,
        title: 'Book club',
        body: 'Owner invited you to join',
        data: { type: 'invite' },
      }),
    ]);
  });

  it('tell the owner when someone joins', async () => {
    const created = await post('/v1/groups', owner, { name: 'Family' });
    const { group } = (await created.json()) as { group: { id: string } };
    const invited = await post(`/v1/groups/${group.id}/invites`, owner, { email: member.email });
    const { link } = (await invited.json()) as { link: string };
    await drain();
    sent = [];

    await post('/v1/invites/accept', member, { token: link.split('/').pop() });
    await drain();

    expect(sent).toEqual([
      expect.objectContaining({
        to: owner.device,
        body: 'Member joined Family',
        data: { type: 'member', groupId: group.id },
      }),
    ]);
  });
});
