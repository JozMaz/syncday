import { newId } from '@syncday/core';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { occurrenceOverrides } from '../db/schema';
import {
  call,
  db,
  iso,
  makeActor,
  makeGroup,
  overrideRow,
  pulled,
  push,
  resetSync,
  ruleRow,
  type Actor,
} from './support/sync';

let owner: Actor;
let member: Actor;
let stranger: Actor;

beforeAll(async () => {
  owner = await makeActor('Owner', 'pro');
  member = await makeActor('Member');
  stranger = await makeActor('Stranger');
});

beforeEach(resetSync);

async function personalRule(actor: Actor) {
  const rule = ruleRow();
  await push(actor, { scheduleRules: [rule] });
  return rule.id as string;
}

async function groupRule(policy: 'owner' | 'everyone' = 'everyone') {
  const group = await makeGroup(owner, [{ actor: member }], policy);
  const rule = ruleRow({ groupId: group });
  await push(owner, { scheduleRules: [rule] });
  return { group, ruleId: rule.id as string };
}

describe('overriding a personal event', () => {
  it('is open to its owner', async () => {
    const ruleId = await personalRule(owner);
    const row = overrideRow(ruleId);
    expect((await push(owner, { occurrenceOverrides: [row] })).rejected).toEqual({});
    expect(await pulled(owner, 'occurrenceOverrides', row.id as string)).toMatchObject({ groupId: null });
  });

  it('is closed to everyone else', async () => {
    const ruleId = await personalRule(owner);
    const row = overrideRow(ruleId, { status: 'cancelled' });
    expect((await push(stranger, { occurrenceOverrides: [row] })).rejected).toEqual({
      occurrenceOverrides: [row.id],
    });
    expect(await db.select().from(occurrenceOverrides)).toEqual([]);
  });

  it('needs the event to exist', async () => {
    const row = overrideRow(newId());
    expect((await push(owner, { occurrenceOverrides: [row] })).rejected).toEqual({
      occurrenceOverrides: [row.id],
    });
  });
});

describe('overriding a group event', () => {
  it('lands in the event\'s group whatever the device says', async () => {
    const { group, ruleId } = await groupRule();
    const row = overrideRow(ruleId, { groupId: null });
    expect((await push(member, { occurrenceOverrides: [row] })).rejected).toEqual({});
    expect(await pulled(owner, 'occurrenceOverrides', row.id as string)).toMatchObject({ groupId: group });
  });

  it('is refused to a member who may only view events', async () => {
    const { ruleId } = await groupRule('owner');
    const row = overrideRow(ruleId);
    expect((await push(member, { occurrenceOverrides: [row] })).rejected).toEqual({
      occurrenceOverrides: [row.id],
    });
  });

  it('is refused to someone outside the group', async () => {
    const { ruleId } = await groupRule();
    const row = overrideRow(ruleId);
    expect((await push(stranger, { occurrenceOverrides: [row] })).rejected).toEqual({
      occurrenceOverrides: [row.id],
    });
  });
});

describe('two overrides for one occurrence', () => {
  it('keeps the first id, takes the newer values and refuses the second id', async () => {
    const ruleId = await personalRule(owner);
    const first = overrideRow(ruleId, { startMinute: 600 });
    await push(owner, { occurrenceOverrides: [first] });

    const second = overrideRow(ruleId, { startMinute: 660, updatedAt: iso(1) });
    const reply = await push(owner, { occurrenceOverrides: [second] });

    expect(reply.status).toBe(200);
    expect(reply.rejected).toEqual({ occurrenceOverrides: [second.id] });
    const stored = await db.select().from(occurrenceOverrides).where(eq(occurrenceOverrides.ruleId, ruleId));
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ id: first.id, startMinute: 660 });
  });

  it('survives both arriving in the same push', async () => {
    const ruleId = await personalRule(owner);
    const first = overrideRow(ruleId, { startMinute: 600 });
    const second = overrideRow(ruleId, { startMinute: 660, updatedAt: iso(1) });

    const reply = await push(owner, { occurrenceOverrides: [first, second] });
    expect(reply.status).toBe(200);
    expect(reply.rejected).toEqual({ occurrenceOverrides: [second.id] });
  });

  it('still lets nobody else take over the occurrence', async () => {
    const ruleId = await personalRule(owner);
    await push(owner, { occurrenceOverrides: [overrideRow(ruleId, { startMinute: 600 })] });

    await push(stranger, { occurrenceOverrides: [overrideRow(ruleId, { startMinute: 0, updatedAt: iso(1) })] });
    const stored = await db.select().from(occurrenceOverrides).where(eq(occurrenceOverrides.ruleId, ruleId));
    expect(stored.map((row) => row.startMinute)).toEqual([600]);
  });
});

describe('team views', () => {
  type Availability = { members: { userId: string; busy: { startMinute: number }[] }[] };

  it('ignore an override filed outside the event\'s group', async () => {
    const { group, ruleId } = await groupRule();
    await db.insert(occurrenceOverrides).values({
      id: newId(),
      userId: stranger.id,
      ruleId,
      occurrenceDate: '2026-10-02',
      status: 'cancelled',
    });

    const response = await call(`/v1/groups/${group}/availability?date=2026-10-02`, owner);
    const body = (await response.json()) as Availability;
    expect(body.members.find((m) => m.userId === member.id)?.busy.map((b) => b.startMinute)).toEqual([540]);
  });
});
