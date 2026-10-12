import { and, count, eq, isNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { groupInvites, groupMembers, groups, users } from '../db/schema';
import { clearGroups, createGroup, db, invite, makeActor, post, tokenFrom } from './support/groupApi';

const activeMembers = async (groupId: string) => {
  const [row] = await db
    .select({ n: count() })
    .from(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), isNull(groupMembers.deletedAt)));
  return row!.n;
};

const statuses = (responses: Response[]) => responses.map((response) => response.status).sort();

beforeEach(clearGroups);

describe('an invitation used at the same moment', () => {
  it('admits exactly one person from a single link', async () => {
    const owner = await makeActor('Owner', 'pro');
    const group = await createGroup(owner);
    const { link } = await invite(owner, group.id, 'shared@example.com');
    const people = await Promise.all(['A', 'B', 'C', 'D', 'E'].map((name) => makeActor(name)));

    const responses = await Promise.all(
      people.map((person) => post('/v1/invites/accept', person, { token: tokenFrom(link) })),
    );

    expect(statuses(responses)).toEqual([200, 409, 409, 409, 409]);
    expect(await activeMembers(group.id)).toBe(2);
  });

  it('counts the same person accepting twice only once', async () => {
    const owner = await makeActor('Owner');
    const group = await createGroup(owner);
    const guest = await makeActor('Guest');
    const { invite: created } = await invite(owner, group.id, guest.email);

    const responses = await Promise.all([
      post(`/v1/invites/${created.id}/accept`, guest),
      post(`/v1/invites/${created.id}/accept`, guest),
    ]);

    expect(statuses(responses)).toEqual([200, 409]);
    expect(await activeMembers(group.id)).toBe(2);
  });
});

describe('member cap under concurrent joins', () => {
  it('holds a free group at three however many accept at once', async () => {
    const owner = await makeActor('Owner', 'pro');
    const group = await createGroup(owner);
    const people = await Promise.all(['A', 'B', 'C', 'D', 'E', 'F'].map((name) => makeActor(name)));
    const links: string[] = [];
    for (const person of people) links.push((await invite(owner, group.id, person.email)).link);
    await db.update(users).set({ plan: 'free' }).where(eq(users.id, owner.id));

    const responses = await Promise.all(
      people.map((person, index) => post('/v1/invites/accept', person, { token: tokenFrom(links[index]!) })),
    );

    expect(statuses(responses)).toEqual([200, 200, 402, 402, 402, 402]);
    expect(await activeMembers(group.id)).toBe(3);
  });

  it('leaves a refused invitation pending so it can be used once there is room', async () => {
    const owner = await makeActor('Owner', 'pro');
    const group = await createGroup(owner);
    const people = await Promise.all(['A', 'B', 'C'].map((name) => makeActor(name)));
    const links: string[] = [];
    for (const person of people) links.push((await invite(owner, group.id, person.email)).link);
    await db.update(users).set({ plan: 'free' }).where(eq(users.id, owner.id));

    for (const [index, person] of people.entries()) {
      await post('/v1/invites/accept', person, { token: tokenFrom(links[index]!) });
    }
    const [refused] = await db
      .select({ status: groupInvites.status, acceptedBy: groupInvites.acceptedBy })
      .from(groupInvites)
      .where(eq(groupInvites.email, people[2]!.email));
    expect(refused).toEqual({ status: 'pending', acceptedBy: null });

    await db.update(users).set({ plan: 'pro' }).where(eq(users.id, owner.id));
    expect((await post('/v1/invites/accept', people[2]!, { token: tokenFrom(links[2]!) })).status).toBe(200);
  });
});

describe('seat cap under concurrent invitations', () => {
  it('hands out no more invitations than a free group has seats', async () => {
    const owner = await makeActor('Owner');
    const group = await createGroup(owner);

    const results = await Promise.all(
      ['a', 'b', 'c', 'd', 'e'].map((name) => invite(owner, group.id, `${name}@example.com`)),
    );

    expect(results.map((result) => result.status).sort()).toEqual([201, 201, 402, 402, 402]);
  });
});

describe('group cap under concurrent creation', () => {
  it('lets a free account end up with exactly one group', async () => {
    const owner = await makeActor('Owner');

    const responses = await Promise.all(
      ['A', 'B', 'C', 'D', 'E'].map((name) => post('/v1/groups', owner, { name })),
    );

    expect(statuses(responses)).toEqual([201, 402, 402, 402, 402]);
    const [owned] = await db
      .select({ n: count() })
      .from(groups)
      .where(and(eq(groups.ownerId, owner.id), isNull(groups.deletedAt)));
    expect(owned!.n).toBe(1);
  });

  it('creates the owner membership with the group', async () => {
    const owner = await makeActor('Owner', 'pro');
    const created = await Promise.all(['A', 'B', 'C'].map((name) => createGroup(owner, name)));
    for (const group of created) expect(await activeMembers(group.id)).toBe(1);
  });
});
