import { newId } from '@syncday/core';
import { exportPKCS8, generateKeyPair } from 'jose';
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
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

const env: Record<string, string> = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
  GOOGLE_CLIENT_IDS: 'test-google',
  APNS_KEY_ID: 'KEY123',
  APNS_TEAM_ID: 'TEAM456',
};

const db = createDb(DATABASE_URL);

interface Actor {
  id: string;
  email: string;
  token: string;
  device: string;
}

async function makeActor(firstName: string, plan: 'free' | 'pro' = 'free'): Promise<Actor> {
  const id = newId();
  const email = `${id}@example.com`;
  const device = (id + newId()).replace(/-/g, '').slice(0, 64);
  await db.insert(users).values({ id, email, firstName, emailVerified: true, plan });
  await db.insert(pushTokens).values({ id: newId(), userId: id, token: device, platform: 'ios' });
  const token = await signAccessToken('test-secret', { sub: id });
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
  await post('/v1/invites/accept', member, { token: link.split('#').pop() });
  await drain();
  sent = [];
  return group.id;
}

function ruleRow(overrides: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    id: newId(),
    activityId: newId(),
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
  const { privateKey } = await generateKeyPair('ES256', { extractable: true });
  env.APNS_KEY = await exportPKCS8(privateKey);
  owner = await makeActor('Owner', 'pro');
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

  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    const { aps, ...data } = JSON.parse(init!.body as string) as {
      aps: { alert: { title: string; body: string } };
    } & Record<string, unknown>;
    sent.push({
      to: new URL(String(url)).pathname.split('/').pop()!,
      ...aps.alert,
      ...(Object.keys(data).length > 0 ? { data } : {}),
    });
    return new Response(null, { status: 200 });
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

  it('never name an event after an activity from somewhere the group cannot see', async () => {
    const groupId = await sharedGroup();
    const elsewhere = newId();
    await db.insert(groups).values({ id: elsewhere, name: 'Private', ownerId: owner.id });
    const secret = newId();
    await db.insert(activities).values({
      id: secret,
      userId: owner.id,
      groupId: elsewhere,
      name: 'Secret project',
      symbol: 'lock',
      color: 'red',
      defaultDurationMin: 60,
    });

    await push(owner, { scheduleRules: [ruleRow({ groupId, activityId: secret, title: null })] });

    expect(sent).toEqual([expect.objectContaining({ to: member.device, body: 'Owner added an event' })]);
  });

  it('collapse into one notification per group however many arrive at once', async () => {
    const groupId = await sharedGroup();

    await push(owner, { scheduleRules: [ruleRow({ groupId }), ruleRow({ groupId }), ruleRow({ groupId })] });

    expect(sent).toEqual([
      expect.objectContaining({
        to: member.device,
        body: 'Owner added 3 events',
        data: { type: 'event', groupId },
      }),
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

  const note = (groupId: string, text: string) => {
    const now = new Date().toISOString();
    return { id: newId(), text, groupId, createdAt: now, updatedAt: now, deletedAt: null };
  };

  it('arrive as one notification when several are posted at once', async () => {
    const groupId = await sharedGroup();

    await push(owner, { groupNotes: [note(groupId, 'One'), note(groupId, 'Two')] });

    expect(sent).toEqual([
      expect.objectContaining({ to: member.device, body: 'Owner posted 2 announcements' }),
    ]);
  });

  it('reach each member at most once a minute', async () => {
    const groupId = await sharedGroup();

    await push(owner, { groupNotes: [note(groupId, 'First')] });
    await push(owner, { groupNotes: [note(groupId, 'Second')] });
    expect(sent.map((message) => message.body)).toEqual(['Owner: First']);

    await push(member, { groupNotes: [note(groupId, 'Reply')] });
    expect(sent.map((message) => message.body)).toEqual(['Owner: First', 'Member: Reply']);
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

  it('push about the same group only once a day, however often it is resent', async () => {
    const created = await post('/v1/groups', owner, { name: 'Book club' });
    const { group } = (await created.json()) as { group: { id: string } };
    const resend = () => post(`/v1/groups/${group.id}/invites`, owner, { email: member.email });

    await Promise.all([resend(), resend(), resend()]);
    await resend();
    await drain();

    expect(sent.filter((push) => push.data?.type === 'invite')).toHaveLength(1);
  });

  it('tell the owner when someone joins', async () => {
    const created = await post('/v1/groups', owner, { name: 'Family' });
    const { group } = (await created.json()) as { group: { id: string } };
    const invited = await post(`/v1/groups/${group.id}/invites`, owner, { email: member.email });
    const { link } = (await invited.json()) as { link: string };
    await drain();
    sent = [];

    await post('/v1/invites/accept', member, { token: link.split('#').pop() });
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
