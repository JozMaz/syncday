import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { signAccessToken } from '../../auth/tokens';
import { createDb } from '../../db/client';
import { groupInvites, groupMembers, groups, users } from '../../db/schema';
import app from '../../index';

export const env = {
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/dayo_test',
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.Syncday',
  GOOGLE_CLIENT_IDS: 'test-google',
};

export const db = createDb(env.DATABASE_URL);

export interface Actor {
  id: string;
  email: string;
  token: string;
}

export async function makeActor(firstName: string, plan: 'free' | 'pro' = 'free'): Promise<Actor> {
  const id = newId();
  const email = `${id}@example.com`;
  await db.insert(users).values({ id, email, firstName, emailVerified: true, plan });
  return { id, email, token: await signAccessToken(env.JWT_SECRET, { sub: id, plan: 'free' }) };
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

export const post = (path: string, actor: Actor, body?: unknown) =>
  call(path, actor, { method: 'POST', body: body ? JSON.stringify(body) : undefined });

export async function createGroup(actor: Actor, name = 'Family') {
  const response = await post('/v1/groups', actor, { name });
  return ((await response.json()) as { group: { id: string } }).group;
}

export async function invite(owner: Actor, groupId: string, email: string) {
  const response = await post(`/v1/groups/${groupId}/invites`, owner, { email });
  return { status: response.status, ...((await response.json()) as { invite: { id: string }; link: string; error?: string }) };
}

export const tokenFrom = (link: string) => link.split('/').pop()!;

export async function inviteStatus(id: string) {
  const [row] = await db.select({ status: groupInvites.status }).from(groupInvites).where(eq(groupInvites.id, id));
  return row?.status;
}

export async function clearGroups() {
  await db.delete(groupInvites);
  await db.delete(groupMembers);
  await db.delete(groups);
}
