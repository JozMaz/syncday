import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../auth/password';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { groupMembers, groups, scheduleRules, sessions, users } from '../db/schema';
import app from '../index';
import { deleteAccount } from '../lib/deleteAccount';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test';

const env = {
  DATABASE_URL,
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
};

const db = createDb(DATABASE_URL);

async function makeUser(firstName: string) {
  const id = newId();
  await db.insert(users).values({ id, email: `${id}@example.com`, firstName, emailVerified: true });
  return { id, token: await signAccessToken(env.JWT_SECRET, { sub: id }) };
}

const deleteMe = (token: string) =>
  app.request('/v1/me', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }, env);

async function groupOf(ownerId: string, memberId: string) {
  const id = newId();
  await db.insert(groups).values({ id, name: 'Family', ownerId });
  await db.insert(groupMembers).values([
    { id: newId(), groupId: id, userId: ownerId, role: 'owner' },
    { id: newId(), groupId: id, userId: memberId, role: 'member' },
  ]);
  return id;
}

function rule(userId: string, groupId: string | null) {
  return {
    id: newId(),
    userId,
    activityId: 'activity-1',
    startMinute: 540,
    durationMin: 30,
    freq: 'none' as const,
    detailScope: 'series' as const,
    interval: 1,
    startDate: '2026-10-02',
    groupId,
    authorId: userId,
  };
}

beforeEach(async () => {
  await db.delete(scheduleRules);
  await db.delete(users);
});

describe('DELETE /v1/me', () => {
  it('strips the account of everything that identifies it and ends its sessions', async () => {
    const alice = await makeUser('Alice');
    await db.insert(sessions).values({
      id: newId(),
      userId: alice.id,
      tokenHash: newId(),
      familyId: newId(),
      expiresAt: new Date(Date.now() + 86_400_000),
    });

    expect((await deleteMe(alice.token)).status).toBe(204);

    const [row] = await db.select().from(users).where(eq(users.id, alice.id));
    expect(row).toMatchObject({ email: null, firstName: null, passwordHash: null });
    expect(row?.deletedAt).toBeInstanceOf(Date);
    expect(await db.select().from(sessions).where(eq(sessions.userId, alice.id))).toHaveLength(0);
  });

  it('deletes personal plans outright and tombstones shared ones', async () => {
    const alice = await makeUser('Alice');
    const bob = await makeUser('Bob');
    const groupId = await groupOf(bob.id, alice.id);
    const personal = rule(alice.id, null);
    const shared = rule(alice.id, groupId);
    await db.insert(scheduleRules).values([personal, shared]);

    await deleteMe(alice.token);

    expect(await db.select().from(scheduleRules).where(eq(scheduleRules.id, personal.id))).toHaveLength(0);
    const [left] = await db.select().from(scheduleRules).where(eq(scheduleRules.id, shared.id));
    expect(left?.deletedAt).toBeInstanceOf(Date);
    const [membership] = await db.select().from(groupMembers).where(eq(groupMembers.userId, alice.id));
    expect(membership?.deletedAt).toBeInstanceOf(Date);
    const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
    expect(group?.deletedAt).toBeNull();
  });

  it('takes the groups the person owned with them, for every member', async () => {
    const alice = await makeUser('Alice');
    const bob = await makeUser('Bob');
    const groupId = await groupOf(alice.id, bob.id);

    await deleteMe(alice.token);

    const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
    expect(group?.deletedAt).toBeInstanceOf(Date);
    const members = await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));
    expect(members.every((member) => member.deletedAt !== null)).toBe(true);
  });

  it('finishes an interrupted deletion when run again', async () => {
    const alice = await makeUser('Alice');
    expect(await deleteAccount(db, alice.id)).toBe(true);
    expect(await deleteAccount(db, alice.id)).toBe(true);
  });

  it('refuses anything more from a deleted account, even with a token still in date', async () => {
    const alice = await makeUser('Alice');
    expect((await deleteMe(alice.token)).status).toBe(204);
    expect((await deleteMe(alice.token)).status).toBe(401);
    const patch = await app.request(
      '/v1/me',
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${alice.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: 'Back' }),
      },
      env,
    );
    expect(patch.status).toBe(401);
  });

  it('asks a password account for its password', async () => {
    const id = newId();
    await db.insert(users).values({
      id,
      email: `${id}@example.com`,
      passwordHash: await hashPassword('correct horse battery'),
    });
    const token = await signAccessToken(env.JWT_SECRET, { sub: id });
    const remove = (body?: unknown) =>
      app.request(
        '/v1/me',
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: body ? JSON.stringify(body) : undefined,
        },
        env,
      );

    expect((await remove()).status).toBe(403);
    expect((await remove({ password: 'not the password' })).status).toBe(403);
    expect((await remove({ password: 'correct horse battery' })).status).toBe(204);
  });
});
