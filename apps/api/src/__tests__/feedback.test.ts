import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signAccessToken } from '../auth/tokens';
import { feedback, users } from '../db/schema';
import { deleteAccount } from '../lib/deleteAccount';
import app from '../index';
import { DAILY_MAILS, DAILY_PER_PERSON } from '../routes/feedback';
import { call, db, env, makeUser, stubServices } from './support/adminApi';

afterEach(() => vi.unstubAllGlobals());
// The caps count the last day's messages, so each test starts from none.
beforeEach(async () => {
  await db.delete(feedback);
});

/** Someone who confirmed their address, as Apple and Google sign-ins always have. */
async function makeWriter() {
  const person = await makeUser();
  await db.update(users).set({ emailVerified: true }).where(eq(users.id, person.id));
  return person;
}

function stubMail() {
  const mails: { to: string; reply_to?: string; subject: string; text: string }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      mails.push(JSON.parse(String(init?.body)));
      return Response.json({ id: 'mail' });
    }),
  );
  return mails;
}

const mailEnv = { RESEND_API_KEY: 're_test', FEEDBACK_EMAIL: 'owner@example.com' };

async function send(userId: string, body: unknown, extraEnv: Record<string, string> = {}) {
  const token = await signAccessToken(env.JWT_SECRET, { sub: userId });
  return app.request(
    '/v1/feedback',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    { ...env, ...extraEnv },
  );
}

const idea = {
  kind: 'idea',
  message: '  A shared shopping list for the family, please.  ',
  context: { appVersion: '1.0 (8)', osVersion: '26.6', device: 'iPhone14,5', language: 'cs' },
};

describe('feedback from the app', () => {
  it('keeps the message with what the app said about itself and the plan', async () => {
    const person = await makeWriter();
    const response = await send(person.id, idea);
    expect(response.status).toBe(201);
    const { id } = (await response.json()) as { id: string };

    const [row] = await db.select().from(feedback).where(eq(feedback.id, id));
    expect(row?.message).toBe('A shared shopping list for the family, please.');
    expect(row?.status).toBe('new');
    expect(row?.context).toEqual({ ...idea.context, plan: 'free' });
  });

  it('turns away an empty message, an unknown kind and a stranger', async () => {
    const person = await makeWriter();
    expect((await send(person.id, { kind: 'idea', message: '   ' })).status).toBe(400);
    expect((await send(person.id, { kind: 'complaint', message: 'Hi' })).status).toBe(400);
    const anonymous = await app.request('/v1/feedback', { method: 'POST', body: JSON.stringify(idea) }, env);
    expect(anonymous.status).toBe(401);
  });

  it('mails it to the inbox that is set, answering to whoever sent it', async () => {
    const mails = stubMail();
    const person = await makeWriter();
    await send(person.id, { kind: 'problem', message: 'The widget stays empty.' }, mailEnv);
    await vi.waitFor(() => expect(mails).toHaveLength(1));
    expect(mails[0]).toMatchObject({ to: 'owner@example.com', reply_to: person.email, subject: 'Syncday Problem: The widget stays empty.' });
    expect(mails[0]!.text).toContain('The widget stays empty.');
  });

  it('goes with the account when the account is deleted', async () => {
    const person = await makeWriter();
    const { id } = (await (await send(person.id, idea)).json()) as { id: string };
    await deleteAccount(db, person.id);
    expect(await db.select().from(feedback).where(eq(feedback.id, id))).toEqual([]);
  });
});

describe('feedback that could flood the inbox', () => {
  it('needs a confirmed address, so a reply reaches the person', async () => {
    const person = await makeUser();
    expect((await send(person.id, idea)).status).toBe(403);
  });

  it('keeps the same message once, however often it is sent', async () => {
    const mails = stubMail();
    const person = await makeWriter();
    const first = (await (await send(person.id, idea, mailEnv)).json()) as { id: string };
    const again = await send(person.id, idea, mailEnv);
    expect(again.status).toBe(201);
    expect(((await again.json()) as { id: string }).id).toBe(first.id);
    expect(await db.select().from(feedback).where(eq(feedback.userId, person.id))).toHaveLength(1);
    await vi.waitFor(() => expect(mails).toHaveLength(1));
  });

  it(`takes ${DAILY_PER_PERSON} a day from one person`, async () => {
    const person = await makeWriter();
    for (let n = 0; n < DAILY_PER_PERSON; n++) {
      expect((await send(person.id, { kind: 'idea', message: `Idea ${n}` })).status).toBe(201);
    }
    expect((await send(person.id, { kind: 'idea', message: 'One more' })).status).toBe(429);
  });

  it(`mails no more than ${DAILY_MAILS} a day, and still keeps the rest`, async () => {
    const others = await makeWriter();
    await db.insert(feedback).values(
      Array.from({ length: DAILY_MAILS }, (_, n) => ({ id: `flood-${n}-${others.id}`, userId: others.id, kind: 'idea' as const, message: `Flood ${n}` })),
    );
    const mails = stubMail();
    const person = await makeWriter();
    expect((await send(person.id, idea, mailEnv)).status).toBe(201);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(mails).toHaveLength(0);
    expect(await db.select().from(feedback).where(eq(feedback.userId, person.id))).toHaveLength(1);
  });
});

describe('feedback in the admin', () => {
  it('lists new messages with their sender and can mark one done', async () => {
    stubServices();
    const admin = await makeUser('admin');
    const person = await makeWriter();
    const { id } = (await (await send(person.id, idea)).json()) as { id: string };

    const listed = (await (await call('/feedback', admin.email)).json()) as {
      items: { id: string; email: string | null }[];
      counts: { new: number; done: number };
    };
    expect(listed.items.find((item) => item.id === id)?.email).toBe(person.email);
    expect(listed.counts.new).toBeGreaterThan(0);

    const patch = await call(`/feedback/${id}`, admin.email, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'done' }),
    });
    expect(patch.status).toBe(204);
    const done = (await (await call('/feedback?status=done', admin.email)).json()) as { items: { id: string }[] };
    expect(done.items.map((item) => item.id)).toContain(id);
  });

  it('is shut to anyone but an admin', async () => {
    stubServices();
    const person = await makeUser();
    expect((await call('/feedback', person.email)).status).toBe(403);
  });
});
