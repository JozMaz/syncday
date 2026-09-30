import { newId } from '@scheduler/core';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { pushTokens, users } from '../db/schema';
import { buildMessages, EXPO_PUSH_URL, sendBatch } from '../lib/expoPush';
import { notifyUsers } from '../lib/push';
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
  token: string;
}

async function makeActor(): Promise<Actor> {
  const id = newId();
  await db.insert(users).values({ id, email: `${id}@example.com` });
  return { id, token: await signAccessToken(env.JWT_SECRET, { sub: id, plan: 'free' }) };
}

const expoToken = () => `ExponentPushToken[${newId()}]`;

const send = (method: 'PUT' | 'DELETE', actor: Actor, body: unknown) =>
  app.request(
    '/v1/me/push-token',
    {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${actor.token}` },
      body: JSON.stringify(body),
    },
    env,
  );

const tokensOf = (userId: string) =>
  db.select().from(pushTokens).where(eq(pushTokens.userId, userId));

/** A stand-in for Expo that answers every message with the given ticket. */
function expo(ticketFor: (to: string) => unknown = () => ({ status: 'ok', id: newId() })) {
  return vi.fn(async (_url: unknown, init?: RequestInit) => {
    const messages = JSON.parse(init!.body as string) as { to: string }[];
    return Response.json({ data: messages.map((message) => ticketFor(message.to)) });
  });
}

let alice: Actor;
let bob: Actor;

beforeAll(async () => {
  alice = await makeActor();
  bob = await makeActor();
});

beforeEach(async () => {
  await db.delete(pushTokens);
});

describe('registering a push token', () => {
  it('stores the token against the caller', async () => {
    const token = expoToken();
    expect((await send('PUT', alice, { token, platform: 'ios' })).status).toBe(204);
    expect(await tokensOf(alice.id)).toMatchObject([{ token, platform: 'ios' }]);
  });

  it('is idempotent for the same device', async () => {
    const token = expoToken();
    await send('PUT', alice, { token, platform: 'ios' });
    await send('PUT', alice, { token, platform: 'ios' });
    expect(await tokensOf(alice.id)).toHaveLength(1);
  });

  it('moves a token to whoever signed in on that device last', async () => {
    const token = expoToken();
    await send('PUT', alice, { token, platform: 'android' });
    await send('PUT', bob, { token, platform: 'android' });

    expect(await tokensOf(alice.id)).toHaveLength(0);
    expect(await tokensOf(bob.id)).toMatchObject([{ token }]);
  });

  it('rejects something that is not an Expo token', async () => {
    expect((await send('PUT', alice, { token: 'nope', platform: 'ios' })).status).toBe(400);
    expect((await send('PUT', alice, { token: expoToken(), platform: 'web' })).status).toBe(400);
  });

  it('requires a signed-in caller', async () => {
    const response = await app.request(
      '/v1/me/push-token',
      { method: 'PUT', body: JSON.stringify({ token: expoToken(), platform: 'ios' }) },
      env,
    );
    expect(response.status).toBe(401);
  });
});

describe('dropping a push token', () => {
  it('removes a token the caller registered', async () => {
    const token = expoToken();
    await send('PUT', alice, { token, platform: 'ios' });
    expect((await send('DELETE', alice, { token })).status).toBe(204);
    expect(await tokensOf(alice.id)).toHaveLength(0);
  });

  it('leaves a token registered by someone else', async () => {
    const token = expoToken();
    await send('PUT', alice, { token, platform: 'ios' });
    expect((await send('DELETE', bob, { token })).status).toBe(204);
    expect(await tokensOf(alice.id)).toHaveLength(1);
  });
});

describe('building Expo messages', () => {
  it('adds the sound, and the channel only on Android', () => {
    const messages = buildMessages(
      [
        { token: 'ios-token', platform: 'ios' },
        { token: 'android-token', platform: 'android' },
      ],
      { title: 'Family', body: 'Hi', data: { type: 'note' } },
    );

    expect(messages).toEqual([
      { to: 'ios-token', title: 'Family', body: 'Hi', data: { type: 'note' }, sound: 'default' },
      {
        to: 'android-token',
        title: 'Family',
        body: 'Hi',
        data: { type: 'note' },
        sound: 'default',
        channelId: 'announcements',
      },
    ]);
  });

  it('sends the access token only when one is configured', async () => {
    const fetcher = expo();
    const messages = buildMessages([{ token: 't', platform: 'ios' }], { title: 'a', body: 'b' });

    await sendBatch(messages, undefined, fetcher);
    await sendBatch(messages, 'secret', fetcher);

    const [url, bare] = fetcher.mock.calls[0]!;
    const authed = fetcher.mock.calls[1]![1]!;
    expect(url).toBe(EXPO_PUSH_URL);
    expect(bare!.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
    });
    expect(authed.headers).toMatchObject({ Authorization: 'Bearer secret' });
  });
});

describe('notifying users', () => {
  it('sends in batches of at most a hundred', async () => {
    await db.insert(pushTokens).values(
      Array.from({ length: 250 }, () => ({
        id: newId(),
        userId: alice.id,
        token: expoToken(),
        platform: 'ios' as const,
      })),
    );
    const fetcher = expo();

    await notifyUsers(db, {}, [alice.id], { title: 'a', body: 'b' }, fetcher);

    const sizes = fetcher.mock.calls.map(([, init]) => JSON.parse(init!.body as string).length);
    expect(sizes).toEqual([100, 100, 50]);
  });

  it('forgets a token Expo says is no longer registered', async () => {
    const dead = expoToken();
    const live = expoToken();
    await db.insert(pushTokens).values([
      { id: newId(), userId: alice.id, token: dead, platform: 'ios' },
      { id: newId(), userId: alice.id, token: live, platform: 'android' },
    ]);

    const fetcher = expo((to) =>
      to === dead
        ? { status: 'error', message: 'gone', details: { error: 'DeviceNotRegistered' } }
        : { status: 'ok', id: newId() },
    );
    await notifyUsers(db, {}, [alice.id], { title: 'a', body: 'b' }, fetcher);

    expect((await tokensOf(alice.id)).map((row) => row.token)).toEqual([live]);
  });

  it('keeps a token after any other kind of error', async () => {
    const token = expoToken();
    await db.insert(pushTokens).values({ id: newId(), userId: alice.id, token, platform: 'ios' });

    const fetcher = expo(() => ({ status: 'error', details: { error: 'MessageRateExceeded' } }));
    await notifyUsers(db, {}, [alice.id], { title: 'a', body: 'b' }, fetcher);

    expect(await tokensOf(alice.id)).toHaveLength(1);
  });

  it('never throws when Expo is down', async () => {
    await db
      .insert(pushTokens)
      .values({ id: newId(), userId: alice.id, token: expoToken(), platform: 'ios' });
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetcher = vi.fn(async () => {
      throw new Error('offline');
    });

    await expect(
      notifyUsers(db, {}, [alice.id], { title: 'a', body: 'b' }, fetcher),
    ).resolves.toBeUndefined();
    expect(quiet).toHaveBeenCalled();
    quiet.mockRestore();
  });

  it('does not call Expo for someone with no devices', async () => {
    const fetcher = expo();
    await notifyUsers(db, {}, [bob.id], { title: 'a', body: 'b' }, fetcher);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
