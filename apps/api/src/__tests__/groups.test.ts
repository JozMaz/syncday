import { newId } from '@syncday/core';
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
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
  GOOGLE_CLIENT_IDS: 'test-google',
};

const db = createDb(DATABASE_URL);

interface Actor {
  id: string;
  email: string;
  token: string;
}

async function makeActor(firstName: string, plan: 'free' | 'pro' = 'free'): Promise<Actor> {
  const id = newId();
  const email = `${id}@example.com`;
  // Signed in through a provider, which is what vouches for the address. The
  // token always says free, so a pro account proves the plan is read from the row.
  await db.insert(users).values({ id, email, firstName, emailVerified: true, plan });
  return { id, email, token: await signAccessToken(env.JWT_SECRET, { sub: id }) };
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
    kind: string;
  };
}

/** The token is the fragment of `https://<host>/l/invite#<token>`. */
const tokenFrom = (link: string) => link.split('#').pop()!;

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

    expect(result.link).toMatch(/^https?:\/\/[^/]+\/l\/invite#/);
    // Nothing is sent without a mail key configured; the link is the delivery.
    expect(result.emailed).toBe(false);
    expect(result.kind).toBe('group');
  });

  it('words the share by the inviter’s account type', async () => {
    const group = await createGroup(owner);
    await db.update(users).set({ accountType: 'family' }).where(eq(users.id, owner.id));
    expect((await invite(owner, group.id, member.email)).kind).toBe('family');
    await db.update(users).set({ accountType: 'business' }).where(eq(users.id, owner.id));
    expect((await invite(owner, group.id, member.email)).kind).toBe('team');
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

  it('hands someone who joins everything the group already held, whatever their cursor', async () => {
    const group = await createGroup(owner);
    const row = ruleRow({ groupId: group.id });
    expect((await pushRules(owner, [row])).status).toBe(200);
    const { link } = await invite(owner, group.id, member.email);

    // The phone has synced before, so it asks only for what is newer than then.
    await new Promise((resolve) => setTimeout(resolve, 30));
    const before = new Date().toISOString();
    await new Promise((resolve) => setTimeout(resolve, 30));
    await post('/v1/invites/accept', member, { token: tokenFrom(link) });

    const joined = await pull(member, before);
    expect(joined.changes.groups?.map((g) => g.id)).toEqual([group.id]);
    expect(joined.changes.scheduleRules?.map((r) => r.id)).toEqual([row.id]);
    expect(joined.changes.groupMembers?.map((m) => m.userId).sort()).toEqual([owner.id, member.id].sort());
    expect(joined.changes.profiles?.map((p) => p.id)).toContain(owner.id);

    // And the people already in learn who arrived, name and all.
    const seen = await pull(owner, before);
    expect(seen.changes.profiles?.map((p) => p.id)).toContain(member.id);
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

  it('carries an address only for someone without a name to show instead', async () => {
    const group = await groupWith('everyone');
    const nameless = await makeActor('');
    await db.update(users).set({ firstName: null }).where(eq(users.id, nameless.id));
    const { link } = await invite(owner, group.id, nameless.email);
    await post('/v1/invites/accept', nameless, { token: tokenFrom(link) });

    const { changes } = await pull(member);
    const emailOf = (actor: Actor) => changes.profiles?.find((profile) => profile.id === actor.id)?.email;
    expect(emailOf(owner)).toBeNull();
    expect(emailOf(member)).toBeNull();
    expect(emailOf(nameless)).toBe(nameless.email);
  });
});

describe('plan limits', () => {
  const limitCode = async (response: Response) => ((await response.json()) as { code?: string }).code;

  it('lets a free owner run one group only', async () => {
    const owner = await makeActor('Olga');
    expect((await post('/v1/groups', owner, { name: 'One' })).status).toBe(201);

    const second = await post('/v1/groups', owner, { name: 'Two' });
    expect(second.status).toBe(402);
    expect(await limitCode(second)).toBe('group_limit');
  });

  it('frees the slot when the group is deleted', async () => {
    const owner = await makeActor('Olga');
    const group = await createGroup(owner);
    await del(`/v1/groups/${group.id}`, owner);
    expect((await post('/v1/groups', owner, { name: 'Again' })).status).toBe(201);
  });

  it('reads pro from the account, not the token', async () => {
    const owner = await makeActor('Petr', 'pro');
    await createGroup(owner, 'A');
    expect((await post('/v1/groups', owner, { name: 'B' })).status).toBe(201);
  });

  it('holds a free group to three people, counting pending invitations', async () => {
    const owner = await makeActor('Olga');
    const group = await createGroup(owner);
    await invite(owner, group.id, 'a@example.com');
    await invite(owner, group.id, 'b@example.com');

    const third = await post(`/v1/groups/${group.id}/invites`, owner, { email: 'c@example.com' });
    expect(third.status).toBe(402);
    expect(await limitCode(third)).toBe('member_limit');

    // Resending to someone already invited replaces the invitation rather than taking a seat.
    const resend = await post(`/v1/groups/${group.id}/invites`, owner, { email: 'b@example.com' });
    expect(resend.status).toBe(201);
  });

  it('lists only invitations still waiting for an answer', async () => {
    const owner = await makeActor('Olga', 'pro');
    const guest = await makeActor('Gita');
    const group = await createGroup(owner);
    const accepted = await invite(owner, group.id, guest.email);
    await invite(owner, group.id, 'late@example.com');
    await invite(owner, group.id, 'waiting@example.com');

    expect((await post('/v1/invites/accept', guest, { token: tokenFrom(accepted.link) })).status).toBe(200);
    await db
      .update(groupInvites)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(groupInvites.email, 'late@example.com'));

    const listed = (await (await call(`/v1/groups/${group.id}/invites`, owner)).json()) as { invites: { email: string }[] };
    expect(listed.invites.map((row) => row.email)).toEqual(['waiting@example.com']);
  });

  it('gives a seat back when an invitation is revoked or expires', async () => {
    const owner = await makeActor('Olga');
    const group = await createGroup(owner);
    const first = await invite(owner, group.id, 'a@example.com');
    await invite(owner, group.id, 'b@example.com');

    await del(`/v1/groups/${group.id}/invites/${first.invite.id}`, owner);
    expect((await post(`/v1/groups/${group.id}/invites`, owner, { email: 'c@example.com' })).status).toBe(201);

    await db.update(groupInvites).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(groupInvites.groupId, group.id));
    expect((await post(`/v1/groups/${group.id}/invites`, owner, { email: 'd@example.com' })).status).toBe(201);
  });

  it('lets nobody new into a group over the limit after a downgrade', async () => {
    const owner = await makeActor('Petr', 'pro');
    const group = await createGroup(owner);
    const people = await Promise.all(['A', 'B', 'C', 'D'].map((name) => makeActor(name)));
    const links = [];
    for (const person of people) links.push((await invite(owner, group.id, person.email)).link);
    for (const [index, person] of people.slice(0, 3).entries()) {
      expect((await post('/v1/invites/accept', person, { token: tokenFrom(links[index]!) })).status).toBe(200);
    }

    await db.update(users).set({ plan: 'free' }).where(eq(users.id, owner.id));

    const late = await post('/v1/invites/accept', people[3]!, { token: tokenFrom(links[3]!) });
    expect(late.status).toBe(402);
    expect(await limitCode(late)).toBe('member_limit');

    const again = await post('/v1/invites/accept', people[0]!, { token: tokenFrom(links[0]!) });
    expect(again.status).not.toBe(402);
  });

  it('goes by the owner plan, not the one joining', async () => {
    const owner = await makeActor('Petr', 'pro');
    const group = await createGroup(owner);
    const guests = await Promise.all(['A', 'B', 'C', 'D'].map((name) => makeActor(name)));
    for (const guest of guests) {
      const { link } = await invite(owner, group.id, guest.email);
      expect((await post('/v1/invites/accept', guest, { token: tokenFrom(link) })).status).toBe(200);
    }
  });
});

describe('shared family goals', () => {
  const now = () => new Date().toISOString();

  const habitRow = (overrides: Record<string, unknown>) => ({
    id: newId(),
    name: 'Water',
    symbol: 'drop.fill',
    color: 'sky',
    kind: 'water',
    unit: 'ml',
    target: 1500,
    step: 250,
    remindEveryMin: 90,
    windowFrom: 480,
    windowTo: 1260,
    sortOrder: 0,
    isArchived: false,
    assigneeId: null,
    groupId: null,
    createdAt: now(),
    updatedAt: now(),
    deletedAt: null,
    ...overrides,
  });

  const logRow = (habitId: string, groupId: string | null = null) => ({
    id: newId(),
    habitId,
    date: '2026-09-29',
    amount: 250,
    minute: 600,
    groupId,
    createdAt: now(),
    updatedAt: now(),
    deletedAt: null,
  });

  const push = (actor: Actor, changes: Record<string, unknown[]>) =>
    post('/v1/sync/push', actor, { changes });

  async function family() {
    const mum = await makeActor('Mum', 'pro');
    const kid = await makeActor('Kid');
    const dad = await makeActor('Dad');
    const group = await createGroup(mum, 'Novaks');
    await patch(`/v1/groups/${group.id}`, mum, { eventPolicy: 'editors' });
    for (const person of [kid, dad]) {
      const { link } = await invite(mum, group.id, person.email);
      await post('/v1/invites/accept', person, { token: tokenFrom(link) });
    }
    return { mum, kid, dad, group };
  }

  it('reaches the child it is set for, who can log it', async () => {
    const { mum, kid, group } = await family();
    const habit = habitRow({ groupId: group.id, assigneeId: kid.id });
    await push(mum, { habits: [habit] });

    const pulled = await pull(kid);
    expect(pulled.changes.habits?.map((row) => row.id)).toContain(habit.id);
    expect(pulled.changes.groups?.find((row) => row.id === group.id)?.ownerPlan).toBe('pro');

    const response = await push(kid, { habitLogs: [logRow(habit.id)] });
    expect(((await response.json()) as { rejected: Record<string, string[]> }).rejected).toEqual({});

    const seen = await pull(mum);
    const log = seen.changes.habitLogs?.find((row) => row.habitId === habit.id);
    expect(log).toMatchObject({ groupId: group.id, authorId: kid.id });
  });

  it('refuses a log from someone the goal is not for', async () => {
    const { mum, kid, dad, group } = await family();
    const habit = habitRow({ groupId: group.id, assigneeId: kid.id });
    await push(mum, { habits: [habit] });

    const response = await push(dad, { habitLogs: [logRow(habit.id, group.id)] });
    const body = (await response.json()) as { rejected: Record<string, string[]> };
    expect(body.rejected.habitLogs).toHaveLength(1);
  });

  it('keeps a plain member from changing the goal', async () => {
    const { mum, kid, group } = await family();
    const habit = habitRow({ groupId: group.id, assigneeId: kid.id });
    await push(mum, { habits: [habit] });

    const response = await push(kid, {
      habits: [{ ...habit, target: 100, updatedAt: new Date(Date.now() + 1000).toISOString() }],
    });
    const body = (await response.json()) as { rejected: Record<string, string[]> };
    expect(body.rejected.habits).toEqual([habit.id]);
  });
});

describe('team', () => {
  async function team() {
    const boss = await makeActor('Boss', 'pro');
    const anna = await makeActor('Anna');
    const group = await createGroup(boss, 'ACME');
    const { link } = await invite(boss, group.id, anna.email);
    await post('/v1/invites/accept', anna, { token: tokenFrom(link) });
    return { boss, anna, group };
  }

  type Availability = { members: { userId: string; busy: { startMinute: number; title: string | null }[] }[] };

  it('shows group events to everyone and private time only by consent', async () => {
    const { boss, anna, group } = await team();
    await pushRules(boss, [ruleRow({ groupId: group.id, title: 'Standup', startDate: '2026-10-01' })]);
    await pushRules(anna, [ruleRow({ title: 'Dentist', startMinute: 780, startDate: '2026-10-01' })]);

    const before = (await (await call(`/v1/groups/${group.id}/availability?date=2026-10-01`, boss)).json()) as Availability;
    const annaBefore = before.members.find((m) => m.userId === anna.id)!;
    expect(annaBefore.busy.map((b) => b.title)).toEqual(['Standup']);

    await patch(`/v1/groups/${group.id}/sharing`, anna, { shareBusy: true });
    const after = (await (await call(`/v1/groups/${group.id}/availability?date=2026-10-01`, boss)).json()) as Availability;
    const annaAfter = after.members.find((m) => m.userId === anna.id)!;
    expect(annaAfter.busy).toHaveLength(2);
    expect(annaAfter.busy[1]).toMatchObject({ startMinute: 780, title: null });
  });

  it('needs the owner to be on Pro', async () => {
    const owner = await makeActor('Free');
    const group = await createGroup(owner);
    const response = await call(`/v1/groups/${group.id}/availability?date=2026-10-01`, owner);
    expect(response.status).toBe(402);
    expect(((await response.json()) as { code: string }).code).toBe('pro_required');
  });

  it('counts planned and done per member for those running the group', async () => {
    const { boss, anna, group } = await team();
    const rule = ruleRow({ groupId: group.id, startDate: '2026-09-01' });
    await pushRules(boss, [rule]);
    await post('/v1/sync/push', anna, {
      changes: {
        occurrenceMarks: [
          {
            id: newId(),
            ruleId: rule.id,
            occurrenceDate: '2026-09-01',
            outcome: 'done',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            deletedAt: null,
          },
        ],
      },
    });

    const response = await call(`/v1/groups/${group.id}/progress?from=2026-09-01&to=2026-09-01`, boss);
    const body = (await response.json()) as { members: { userId: string; planned: number; done: number }[] };
    expect(body.members.find((m) => m.userId === anna.id)).toMatchObject({ planned: 1, done: 1 });

    expect((await call(`/v1/groups/${group.id}/progress?from=2026-09-01&to=2026-09-01`, anna)).status).toBe(403);
  });
});

describe('club answers and announcements', () => {
  const stamp = () => ({ createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deletedAt: null });

  async function club() {
    const coach = await makeActor('Coach', 'pro');
    const player = await makeActor('Player');
    const group = await createGroup(coach, 'Tuesday football');
    await patch(`/v1/groups/${group.id}`, coach, { eventPolicy: 'owner' });
    const { link } = await invite(coach, group.id, player.email);
    await post('/v1/invites/accept', player, { token: tokenFrom(link) });
    return { coach, player, group };
  }

  const rejected = async (response: Response) =>
    ((await response.json()) as { rejected: Record<string, string[]> }).rejected;

  it('lets any member answer, but nobody outside the group', async () => {
    const { player, group } = await club();
    const answer = { id: newId(), ruleId: newId(), occurrenceDate: '2026-10-01', answer: 'going', groupId: group.id, ...stamp() };
    expect(await rejected(await post('/v1/sync/push', player, { changes: { eventResponses: [answer] } }))).toEqual({});

    const outsider = await makeActor('Outsider');
    const intruder = { ...answer, id: newId() };
    expect((await rejected(await post('/v1/sync/push', outsider, { changes: { eventResponses: [intruder] } }))).eventResponses).toHaveLength(1);
  });

  it('keeps announcements to those who run the group', async () => {
    const { coach, player, group } = await club();
    const note = (text: string) => ({ id: newId(), text, groupId: group.id, ...stamp() });
    expect(await rejected(await post('/v1/sync/push', coach, { changes: { groupNotes: [note('No practice Thursday')] } }))).toEqual({});
    expect((await rejected(await post('/v1/sync/push', player, { changes: { groupNotes: [note('Party!')] } }))).groupNotes).toHaveLength(1);
  });
});
