import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { groupInvites, users } from '../db/schema';
import { INVITE_QUOTA } from '../lib/inviteQuota';
import {
  call,
  clearGroups,
  createGroup,
  db,
  invite,
  inviteStatus,
  makeActor,
  post,
  tokenFrom,
  type Actor,
} from './support/groupApi';

const DAY_MS = 86_400_000;

async function seedSentInvites(owner: Actor, groupId: string, n: number, createdAt = new Date()) {
  await db.insert(groupInvites).values(
    Array.from({ length: n }, () => ({
      id: newId(),
      groupId,
      email: `${newId()}@example.com`,
      tokenHash: newId(),
      invitedBy: owner.id,
      status: 'revoked' as const,
      expiresAt: new Date(Date.now() + DAY_MS),
      createdAt,
    })),
  );
}

const deleteAccountRow = (actor: Actor) =>
  db.update(users).set({ deletedAt: new Date() }).where(eq(users.id, actor.id));

beforeEach(clearGroups);

describe('invitation quotas', () => {
  it(`caps one sender at ${INVITE_QUOTA.perSenderPerDay} invitations a day`, async () => {
    const owner = await makeActor('Owner', 'pro');
    const group = await createGroup(owner);
    await seedSentInvites(owner, group.id, INVITE_QUOTA.perSenderPerDay);

    const refused = await invite(owner, group.id, 'one-more@example.com');
    expect(refused.status).toBe(429);
    expect(refused.error).toMatch(/try again tomorrow/);
  });

  it('forgets invitations older than a day', async () => {
    const owner = await makeActor('Owner', 'pro');
    const group = await createGroup(owner);
    const yesterday = new Date(Date.now() - DAY_MS - 60_000);
    await seedSentInvites(owner, group.id, INVITE_QUOTA.perSenderPerDay, yesterday);

    expect((await invite(owner, group.id, 'fresh@example.com')).status).toBe(201);
  });

  it('counts resends to the same address, across every group', async () => {
    const owner = await makeActor('Owner', 'pro');
    const group = await createGroup(owner);
    for (let i = 0; i < INVITE_QUOTA.perRecipientPerDay; i += 1) {
      expect((await invite(owner, group.id, 'target@example.com')).status).toBe(201);
    }
    expect((await invite(owner, group.id, 'target@example.com')).status).toBe(429);

    const other = await makeActor('Other');
    const otherGroup = await createGroup(other);
    expect((await invite(other, otherGroup.id, 'target@example.com')).status).toBe(429);
  });

  it('holds under a burst of concurrent resends', async () => {
    const owner = await makeActor('Owner', 'pro');
    const group = await createGroup(owner);
    const burst = 12;
    const results = await Promise.all(
      Array.from({ length: burst }, () => invite(owner, group.id, 'burst@example.com')),
    );
    const sent = results.filter((result) => result.status === 201).length;
    expect(sent).toBe(INVITE_QUOTA.perRecipientPerDay);
    expect(results.filter((result) => result.status === 429)).toHaveLength(burst - sent);
  });
});

describe('a deleted account', () => {
  it('cannot create a group', async () => {
    const ghost = await makeActor('Ghost');
    await deleteAccountRow(ghost);
    expect((await post('/v1/groups', ghost, { name: 'Haunt' })).status).toBe(401);
  });

  it('cannot accept an invitation, which stays usable', async () => {
    const owner = await makeActor('Owner');
    const group = await createGroup(owner);
    const ghost = await makeActor('Ghost');
    const { link, invite: created } = await invite(owner, group.id, ghost.email);
    await deleteAccountRow(ghost);

    expect((await post('/v1/invites/accept', ghost, { token: tokenFrom(link) })).status).toBe(401);
    expect((await post(`/v1/invites/${created.id}/accept`, ghost)).status).toBe(401);
    expect(await inviteStatus(created.id)).toBe('pending');
  });

  it('cannot manage the groups it owned', async () => {
    const ghost = await makeActor('Ghost');
    const group = await createGroup(ghost);
    await deleteAccountRow(ghost);

    const rename = await call(`/v1/groups/${group.id}`, ghost, {
      method: 'PATCH',
      body: JSON.stringify({ name: 'X' }),
    });
    expect(rename.status).toBe(401);
    expect((await invite(ghost, group.id, 'someone@example.com')).status).toBe(401);
  });
});

describe('declining', () => {
  it('leaves an invitation that was already accepted alone', async () => {
    const owner = await makeActor('Owner');
    const group = await createGroup(owner);
    const guest = await makeActor('Guest');
    const { invite: created } = await invite(owner, group.id, guest.email);
    await post(`/v1/invites/${created.id}/accept`, guest);

    expect((await post(`/v1/invites/${created.id}/decline`, guest)).status).toBe(204);
    expect(await inviteStatus(created.id)).toBe('accepted');
  });
});
