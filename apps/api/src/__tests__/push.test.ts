import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { createDb } from '../db/client';
import { pushTokens, users } from '../db/schema';
import { exportPKCS8, generateKeyPair, decodeProtectedHeader, decodeJwt } from 'jose';
import { APNS_PRODUCTION, APNS_SANDBOX, buildPayload } from '../lib/apns';
import { notifyUsers } from '../lib/push';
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
  token: string;
}

async function makeActor(): Promise<Actor> {
  const id = newId();
  await db.insert(users).values({ id, email: `${id}@example.com` });
  return { id, token: await signAccessToken(env.JWT_SECRET, { sub: id }) };
}

/** A plausible APNs device token: 64 hex characters. */
const deviceToken = () => (newId() + newId()).replace(/-/g, '').slice(0, 64);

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
    const token = deviceToken();
    expect((await send('PUT', alice, { token, platform: 'ios' })).status).toBe(204);
    expect(await tokensOf(alice.id)).toMatchObject([{ token, platform: 'ios' }]);
  });

  it('is idempotent for the same device', async () => {
    const token = deviceToken();
    await send('PUT', alice, { token, platform: 'ios' });
    await send('PUT', alice, { token, platform: 'ios' });
    expect(await tokensOf(alice.id)).toHaveLength(1);
  });

  it('moves a token to whoever signed in on that device last', async () => {
    const token = deviceToken();
    await send('PUT', alice, { token, platform: 'ios' });
    await send('PUT', bob, { token, platform: 'ios' });

    expect(await tokensOf(alice.id)).toHaveLength(0);
    expect(await tokensOf(bob.id)).toMatchObject([{ token }]);
  });

  it('stores the token lower-cased, as APNs hands it out in either case', async () => {
    const token = deviceToken();
    await send('PUT', alice, { token: token.toUpperCase(), platform: 'ios' });
    expect(await tokensOf(alice.id)).toMatchObject([{ token }]);
  });

  it('rejects something that is not an APNs device token', async () => {
    expect((await send('PUT', alice, { token: 'nope', platform: 'ios' })).status).toBe(400);
    expect((await send('PUT', alice, { token: `ExponentPushToken[${newId()}]`, platform: 'ios' })).status).toBe(400);
    expect((await send('PUT', alice, { token: deviceToken(), platform: 'web' })).status).toBe(400);
    expect((await send('PUT', alice, { token: deviceToken(), platform: 'android' })).status).toBe(400);
  });

  it('requires a signed-in caller', async () => {
    const response = await app.request(
      '/v1/me/push-token',
      { method: 'PUT', body: JSON.stringify({ token: deviceToken(), platform: 'ios' }) },
      env,
    );
    expect(response.status).toBe(401);
  });
});

describe('dropping a push token', () => {
  it('removes a token the caller registered', async () => {
    const token = deviceToken();
    await send('PUT', alice, { token, platform: 'ios' });
    expect((await send('DELETE', alice, { token })).status).toBe(204);
    expect(await tokensOf(alice.id)).toHaveLength(0);
  });

  it('leaves a token registered by someone else', async () => {
    const token = deviceToken();
    await send('PUT', alice, { token, platform: 'ios' });
    expect((await send('DELETE', bob, { token })).status).toBe(204);
    expect(await tokensOf(alice.id)).toHaveLength(1);
  });
});

let apnsEnv: { APNS_KEY: string; APNS_KEY_ID: string; APNS_TEAM_ID: string };

beforeAll(async () => {
  const { privateKey } = await generateKeyPair('ES256', { extractable: true });
  apnsEnv = { APNS_KEY: await exportPKCS8(privateKey), APNS_KEY_ID: 'KEY123', APNS_TEAM_ID: 'TEAM456' };
});

interface ApnsCall {
  host: string;
  token: string;
  headers: Record<string, string>;
  payload: Record<string, unknown>;
}

/** A stand-in for APNs that answers each device by token and host. */
function apns(answer: (token: string, host: string) => { status: number; reason?: string } = () => ({ status: 200 })) {
  const calls: ApnsCall[] = [];
  const fetcher = vi.fn(async (url: unknown, init?: RequestInit) => {
    const { origin, pathname } = new URL(String(url));
    const token = pathname.split('/').pop()!;
    calls.push({
      host: origin,
      token,
      headers: init!.headers as Record<string, string>,
      payload: JSON.parse(init!.body as string),
    });
    const { status, reason } = answer(token, origin);
    return status === 200 ? new Response(null, { status }) : Response.json({ reason }, { status });
  });
  return { fetcher, calls };
}

async function register(...tokens: string[]) {
  await db.insert(pushTokens).values(tokens.map((token) => ({ id: newId(), userId: alice.id, token, platform: 'ios' as const })));
}

describe('building the APNs payload', () => {
  it('puts the routing data next to the alert', () => {
    expect(JSON.parse(buildPayload({ title: 'Family', body: 'Hi', data: { type: 'note', groupId: 'g1' } }))).toEqual({
      type: 'note',
      groupId: 'g1',
      aps: { alert: { title: 'Family', body: 'Hi' }, sound: 'default' },
    });
  });

  it('lets each device word the body in its own language', () => {
    const payload = JSON.parse(
      buildPayload({
        title: 'Family',
        body: 'Anna added Swim',
        localized: { key: '%@ added %@', args: ['Anna', 'Swim'] },
      }),
    );
    expect(payload.aps.alert).toEqual({
      title: 'Family',
      body: 'Anna added Swim',
      'loc-key': '%@ added %@',
      'loc-args': ['Anna', 'Swim'],
    });
  });
});

describe('notifying users', () => {
  it('signs each request for the app with the configured key', async () => {
    const token = deviceToken();
    await register(token);
    const { fetcher, calls } = apns();

    await notifyUsers(db, apnsEnv, [alice.id], { title: 'a', body: 'b' }, fetcher);

    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ host: APNS_PRODUCTION, token });
    expect(calls[0]!.headers).toMatchObject({ 'apns-topic': 'com.josh.Syncday', 'apns-push-type': 'alert' });
    const jwt = calls[0]!.headers.authorization!.replace('bearer ', '');
    expect(decodeProtectedHeader(jwt)).toMatchObject({ alg: 'ES256', kid: 'KEY123' });
    expect(decodeJwt(jwt)).toMatchObject({ iss: 'TEAM456' });
  });

  it('retries a development build’s token against the sandbox', async () => {
    const token = deviceToken();
    await register(token);
    const { fetcher, calls } = apns((_, host) =>
      host === APNS_PRODUCTION ? { status: 400, reason: 'BadDeviceToken' } : { status: 200 },
    );

    await notifyUsers(db, apnsEnv, [alice.id], { title: 'a', body: 'b' }, fetcher);

    expect(calls.map((call) => call.host)).toEqual([APNS_PRODUCTION, APNS_SANDBOX]);
    expect(await tokensOf(alice.id)).toHaveLength(1);
  });

  it('forgets a token APNs says is gone', async () => {
    const dead = deviceToken();
    const unknown = deviceToken();
    const live = deviceToken();
    await register(dead, unknown, live);
    const { fetcher } = apns((token) =>
      token === dead
        ? { status: 410, reason: 'Unregistered' }
        : token === unknown
          ? { status: 400, reason: 'BadDeviceToken' }
          : { status: 200 },
    );

    await notifyUsers(db, apnsEnv, [alice.id], { title: 'a', body: 'b' }, fetcher);

    expect((await tokensOf(alice.id)).map((row) => row.token)).toEqual([live]);
  });

  it('keeps a token after any other kind of error', async () => {
    await register(deviceToken());
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { fetcher } = apns(() => ({ status: 429, reason: 'TooManyRequests' }));

    await notifyUsers(db, apnsEnv, [alice.id], { title: 'a', body: 'b' }, fetcher);

    expect(await tokensOf(alice.id)).toHaveLength(1);
    quiet.mockRestore();
  });

  it('never throws when APNs is unreachable', async () => {
    await register(deviceToken());
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetcher = vi.fn(async () => {
      throw new Error('offline');
    });

    await expect(notifyUsers(db, apnsEnv, [alice.id], { title: 'a', body: 'b' }, fetcher)).resolves.toBeUndefined();
    expect(quiet).toHaveBeenCalled();
    quiet.mockRestore();
  });

  it('stays off without APNs credentials, and for someone with no devices', async () => {
    await register(deviceToken());
    const { fetcher } = apns();
    await notifyUsers(db, {}, [alice.id], { title: 'a', body: 'b' }, fetcher);
    await notifyUsers(db, apnsEnv, [bob.id], { title: 'a', body: 'b' }, fetcher);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
