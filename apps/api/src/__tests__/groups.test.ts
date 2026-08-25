import { newId } from '@scheduler/core';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import {
  activities,
  groupInvites,
  groupMembers,
  groups,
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
}

async function makeActor(firstName: string): Promise<Actor> {
  const id = newId();
  const email = `${id}@example.com`;
  // Signed in through a provider, which is what vouches for the address.
  await db.insert(users).values({ id, email, firstName, emailVerified: true });
  return { id, email, token: await signAccessToken(env.JWT_SECRET, { sub: id, plan: 'free' }) };
}

const call = (path: string, actor: Actor, init: RequestInit = {}) =>
  app.request(
    path,
    {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${actor.token}`,
        ...init.headers,
      },
    },
    env,
  );

const post = (path: string, actor: Actor, body?: unknown) =>
  call(path, actor, { method: 'POST', body: body ? JSON.stringify(body) : undefined });

const patch = (path: string, actor: Actor, body: unknown) =>
  call(path, actor, { method: 'PATCH', body: JSON.stringify(body) });

const del = (path: string, actor: Actor) => call(path, actor, { method: 'DELETE' });

async function createGroup(actor: Actor, name = 'Family') {
  const response = await post('/v1/groups', actor, { name });
  const body = (await response.json()) as {
    group: { id: string; name: string; eventPolicy: string };
    member: { userId: string; role: string };
  };
  return { ...body.group, member: body.member };
}

async function invite(owner: Actor, groupId: string, email: string, role?: string) {
  const response = await post(`/v1/groups/${groupId}/invites`, owner, { email, role });
  return (await response.json()) as {
    invite: { id: string };
    link: string;
    emailed: boolean;
  };
}

/** Token is the tail of `scheduler://invite/<token>`. */
const tokenFrom = (link: string) => link.split('/').pop()!;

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

const pushRules = (actor: Actor, rows: unknown[]) =>
  post('/v1/sync/push', actor, { changes: { scheduleRules: rows } });

const pull = async (actor: Actor, since?: string) => {
  const response = await call(
    `/v1/sync/pull${since ? `?since=${encodeURIComponent(since)}` : ''}`,
    actor,
  );
  return (await response.json()) as {
    cursor: string;
    groupIds: string[];
    changes: Record<string, Record<string, unknown>[]>;
  };
};

let owner: Actor;
let member: Actor;
let stranger: Actor;

beforeAll(async () => {
  owner = await makeActor('Owner');
  member = await makeActor('Member');
  stranger = await makeActor('Stranger');
});

beforeEach(async () => {
  await db.delete(scheduleRules);
  await db.delete(activities);
  await db.delete(groupInvites);
  await db.delete(groupMembers);
  await db.delete(groups);
});

describe('creating a group', () => {
  it('makes the creator its owner', async () => {
    const group = await createGroup(owner);
    expect(group.name).toBe('Family');
    expect(group.eventPolicy).toBe('everyone');
    // Handed back so the app can draw the group without waiting for a sync.
    expect(group.member).toMatchObject({ userId: owner.id, role: 'owner' });

    const { groupIds, changes } = await pull(owner);
    expect(groupIds).toEqual([group.id]);
    expect(changes.groupMembers?.[0]).toMatchObject({ userId: owner.id, role: 'owner' });
  });

  it('refuses a nameless group', async () => {
    expect((await post('/v1/groups', owner, { name: '  ' })).status).toBe(400);
  });

  it('is invisible to everyone else', async () => {
    await createGroup(owner);
    expect((await pull(stranger)).groupIds).toEqual([]);
  });
});

describe('invitations', () => {
  it('hands back a link the app can share', async () => {
    const group = await createGroup(owner);
    const result = await invite(owner, group.id, member.email);

    expect(result.link).toMatch(/^scheduler:\/\/invite\//);
    // Nothing is sent without a mail key configured; the link is the delivery.
    expect(result.emailed).toBe(false);
  });

  it('normalises the address so sign-in matches it', async () => {
    const group = await createGroup(owner);
    await invite(owner, group.id, member.email.toUpperCase());

    const response = await call('/v1/invites/pending', member);
    const { invites } = (await response.json()) as { invites: { email: string }[] };
    expect(invites).toHaveLength(1);
    expect(invites[0]!.email).toBe(member.email);
  });

  it('lets only the owner invite', async () => {
    const group = await createGroup(owner);
    expect((await post(`/v1/groups/${group.id}/invites`, stranger, {
      email: 'x@example.com',
    })).status).toBe(404);
  });

  it('rejects an address that is not one', async () => {
    const group = await createGroup(owner);
    expect((await post(`/v1/groups/${group.id}/invites`, owner, { email: 'nope' })).status).toBe(
      400,
    );
  });

  it('joins the group when the link is opened', async () => {
    const group = await createGroup(owner);
    const { link } = await invite(owner, group.id, member.email);

    const accepted = await post('/v1/invites/accept', member, { token: tokenFrom(link) });
    expect(accepted.status).toBe(200);
    expect((await pull(member)).groupIds).toEqual([group.id]);
  });

  it('will not let the same link be used twice', async () => {
    const group = await createGroup(owner);
    const { link } = await invite(owner, group.id, member.email);
    await post('/v1/invites/accept', member, { token: tokenFrom(link) });

    const again = await post('/v1/invites/accept', stranger, { token: tokenFrom(link) });
    expect(again.status).toBe(409);
  });

  it('accepts from the in-app list without a token', async () => {
    const group = await createGroup(owner);
    const { invite: created } = await invite(owner, group.id, member.email);

    expect((await post(`/v1/invites/${created.id}/accept`, member)).status).toBe(200);
    expect((await pull(member)).groupIds).toEqual([group.id]);
  });

  it('refuses an invitation to an address nobody has proved they own', async () => {
    const group = await createGroup(owner);
    const unverified = await makeActor('Unverified');
    await db
      .update(users)
      .set({ emailVerified: false })
      .where(eq(users.id, unverified.id));

    const { invite: created } = await invite(owner, group.id, unverified.email);

    // Otherwise registering with somebody else's address would hand over their
    // invitations. The share link still works: there the token is the proof.
    expect((await post(`/v1/invites/${created.id}/accept`, unverified)).status).toBe(403);
  });

  it('still honours a share link for an unverified address', async () => {
    const group = await createGroup(owner);
    const unverified = await makeActor('LinkOnly');
    await db
      .update(users)
      .set({ emailVerified: false })
      .where(eq(users.id, unverified.id));

    const { link } = await invite(owner, group.id, unverified.email);
    expect((await post('/v1/invites/accept', unverified, { token: tokenFrom(link) })).status).toBe(
      200,
    );
  });

  it('refuses an invitation addressed to somebody else', async () => {
    const group = await createGroup(owner);
    const { invite: created } = await invite(owner, group.id, member.email);

    expect((await post(`/v1/invites/${created.id}/accept`, stranger)).status).toBe(403);
  });

  it('revoking kills the link', async () => {
    const group = await createGroup(owner);
    const { invite: created, link } = await invite(owner, group.id, member.email);
    await del(`/v1/groups/${group.id}/invites/${created.id}`, owner);

    expect((await post('/v1/invites/accept', member, { token: tokenFrom(link) })).status).toBe(409);
  });

  it('re-inviting retires the first link', async () => {
    const group = await createGroup(owner);
    const first = await invite(owner, group.id, member.email);
    const second = await invite(owner, group.id, member.email);

    expect((await post('/v1/invites/accept', member, { token: tokenFrom(first.link) })).status).toBe(
      409,
    );
    expect(
      (await post('/v1/invites/accept', member, { token: tokenFrom(second.link) })).status,
    ).toBe(200);
  });

  it('refuses to invite somebody already in the group', async () => {
    const group = await createGroup(owner);
    const { link } = await invite(owner, group.id, member.email);
    await post('/v1/invites/accept', member, { token: tokenFrom(link) });

    expect((await post(`/v1/groups/${group.id}/invites`, owner, {
      email: member.email,
    })).status).toBe(409);
  });
});

async function groupWith(policy: 'owner' | 'editors' | 'everyone', role?: 'editor') {
  const group = await createGroup(owner);
  const { link } = await invite(owner, group.id, member.email, role);
  await post('/v1/invites/accept', member, { token: tokenFrom(link) });
  if (policy !== 'everyone') await patch(`/v1/groups/${group.id}`, owner, { eventPolicy: policy });
  return group;
}

describe('sharing events', () => {
  it('shows an event added by one member to the others', async () => {
    const group = await groupWith('everyone');
    const row = ruleRow({ groupId: group.id, title: 'Dinner' });
    expect((await pushRules(member, [row])).status).toBe(200);

    const { changes } = await pull(owner);
    const found = changes.scheduleRules?.find((r) => r.id === row.id);
    expect(found).toMatchObject({ title: 'Dinner', groupId: group.id });
  });

  it('stamps the author so the card can say who added it', async () => {
    const group = await groupWith('everyone');
    const row = ruleRow({ groupId: group.id, authorId: 'a-lie' });
    await pushRules(member, [row]);

    const { changes } = await pull(owner);
    expect(changes.scheduleRules?.find((r) => r.id === row.id)?.authorId).toBe(member.id);
  });

  it('keeps the original author when someone else edits it', async () => {
    const group = await groupWith('everyone');
    const row = ruleRow({ groupId: group.id });
    await pushRules(member, [row]);

    await pushRules(owner, [
      { ...row, title: 'Edited', updatedAt: new Date(Date.now() + 60_000).toISOString() },
    ]);

    const { changes } = await pull(owner);
    const found = changes.scheduleRules?.find((r) => r.id === row.id);
    expect(found).toMatchObject({ title: 'Edited', authorId: member.id });
  });

  it('leaves personal events out of the group', async () => {
    await groupWith('everyone');
    const row = ruleRow({ title: 'Private' });
    await pushRules(member, [row]);

    const { changes } = await pull(owner);
    expect(changes.scheduleRules?.find((r) => r.id === row.id)).toBeUndefined();
  });
});

describe('write permission', () => {
  it('refuses a member under the owner-only policy', async () => {
    const group = await groupWith('owner');
    const row = ruleRow({ groupId: group.id });
    const response = await pushRules(member, [row]);

    // Named, so the app can stop resending what will never be accepted.
    expect(((await response.json()) as { rejected: Record<string, string[]> }).rejected)
      .toMatchObject({ scheduleRules: [row.id] });
    expect((await pull(owner)).changes.scheduleRules ?? []).toEqual([]);
  });

  it('names a personal row refused to somebody else', async () => {
    const row = ruleRow({ title: 'Theirs' });
    await pushRules(owner, [row]);

    const response = await pushRules(stranger, [
      { ...row, title: 'Stolen', updatedAt: new Date(Date.now() + 60_000).toISOString() },
    ]);
    expect(((await response.json()) as { rejected: Record<string, string[]> }).rejected)
      .toMatchObject({ scheduleRules: [row.id] });
  });

  it('admits a chosen editor under the editors policy', async () => {
    const group = await groupWith('editors', 'editor');
    const row = ruleRow({ groupId: group.id });
    await pushRules(member, [row]);

    expect((await pull(owner)).changes.scheduleRules?.[0]).toMatchObject({ id: row.id });
  });

  it('refuses a plain member under the editors policy', async () => {
    const group = await groupWith('editors');
    await pushRules(member, [ruleRow({ groupId: group.id })]);
    expect((await pull(owner)).changes.scheduleRules ?? []).toEqual([]);
  });

  it('lets the owner write whatever the policy says', async () => {
    const group = await groupWith('owner');
    const row = ruleRow({ groupId: group.id });
    await pushRules(owner, [row]);
    expect((await pull(owner)).changes.scheduleRules?.[0]).toMatchObject({ id: row.id });
  });

  it('refuses a stranger pushing into a group entirely', async () => {
    const group = await groupWith('everyone');
    await pushRules(stranger, [ruleRow({ groupId: group.id })]);
    expect((await pull(owner)).changes.scheduleRules ?? []).toEqual([]);
  });

  it('refuses a read-only member editing an existing group event', async () => {
    const group = await groupWith('owner');
    const row = ruleRow({ groupId: group.id, title: 'Original' });
    await pushRules(owner, [row]);

    await pushRules(member, [
      { ...row, title: 'Hijacked', updatedAt: new Date(Date.now() + 60_000).toISOString() },
    ]);

    const { changes } = await pull(owner);
    expect(changes.scheduleRules?.find((r) => r.id === row.id)).toMatchObject({
      title: 'Original',
    });
  });

  it('refuses claiming a personal row that belongs to someone else', async () => {
    const row = ruleRow({ title: 'Theirs' });
    await pushRules(owner, [row]);

    await pushRules(stranger, [
      { ...row, title: 'Stolen', updatedAt: new Date(Date.now() + 60_000).toISOString() },
    ]);

    const { changes } = await pull(owner);
    expect(changes.scheduleRules?.find((r) => r.id === row.id)).toMatchObject({ title: 'Theirs' });
  });

  it('refuses pushing an event into a group the pusher only reads', async () => {
    const group = await groupWith('owner');
    const row = ruleRow({ title: 'Mine' });
    await pushRules(member, [row]);

    await pushRules(member, [
      { ...row, groupId: group.id, updatedAt: new Date(Date.now() + 60_000).toISOString() },
    ]);

    expect((await pull(owner)).changes.scheduleRules ?? []).toEqual([]);
  });
});

describe('membership changes', () => {
  it('promotes a member to editor', async () => {
    const group = await groupWith('editors');
    expect((await patch(`/v1/groups/${group.id}/members/${member.id}`, owner, {
      role: 'editor',
    })).status).toBe(200);

    const row = ruleRow({ groupId: group.id });
    await pushRules(member, [row]);
    expect((await pull(owner)).changes.scheduleRules?.[0]).toMatchObject({ id: row.id });
  });

  it('lets only the owner change roles', async () => {
    const group = await groupWith('everyone');
    expect((await patch(`/v1/groups/${group.id}/members/${owner.id}`, member, {
      role: 'editor',
    })).status).toBe(403);
  });

  it('keeps the owner from being demoted or removed', async () => {
    const group = await groupWith('everyone');
    expect((await patch(`/v1/groups/${group.id}/members/${owner.id}`, owner, {
      role: 'member',
    })).status).toBe(403);
    expect((await del(`/v1/groups/${group.id}/members/${owner.id}`, owner)).status).toBe(403);
  });

  it('hides the group content once a member leaves', async () => {
    const group = await groupWith('everyone');
    await pushRules(owner, [ruleRow({ groupId: group.id })]);
    expect((await pull(member)).changes.scheduleRules).toHaveLength(1);

    expect((await post(`/v1/groups/${group.id}/leave`, member)).status).toBe(204);

    const after = await pull(member);
    expect(after.groupIds).toEqual([]);
    expect(after.changes.scheduleRules ?? []).toEqual([]);
  });

  it('stops the owner walking out on their own group', async () => {
    const group = await groupWith('everyone');
    expect((await post(`/v1/groups/${group.id}/leave`, owner)).status).toBe(409);
  });

  it('removing a member takes their access with it', async () => {
    const group = await groupWith('everyone');
    await del(`/v1/groups/${group.id}/members/${member.id}`, owner);
    expect((await pull(member)).groupIds).toEqual([]);
  });

  it('deleting the group clears it for everyone', async () => {
    const group = await groupWith('everyone');
    expect((await del(`/v1/groups/${group.id}`, owner)).status).toBe(204);
    expect((await pull(member)).groupIds).toEqual([]);
    expect((await pull(owner)).groupIds).toEqual([]);
  });
});

describe('profiles', () => {
  it('sends the people in a group so their names can be drawn', async () => {
    await groupWith('everyone');
    const { changes } = await pull(owner);
    const ids = (changes.profiles ?? []).map((profile) => profile.id);
    expect(ids).toContain(member.id);
    expect(ids).toContain(owner.id);
  });

  it('does not leak anyone outside the group', async () => {
    await groupWith('everyone');
    const { changes } = await pull(owner);
    expect((changes.profiles ?? []).map((p) => p.id)).not.toContain(stranger.id);
  });
});
