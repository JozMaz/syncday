import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { activities, scheduleRules } from '../db/schema';
import { deleteAccount } from '../lib/deleteAccount';
import { MAX_CLOCK_AHEAD_MS, PULL_LAG_MS } from '../sync/timestamps';
import {
  activityRow,
  db,
  iso,
  makeActor,
  makeGroup,
  pull,
  pulled,
  push,
  ruleRow,
  type Actor,
} from './support/sync';

let alice: Actor;
let bob: Actor;

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

/** Written straight to the database, as if a push had stamped it `agoMs` ago. */
async function storedActivity(owner: Actor, agoMs: number) {
  const at = new Date(Date.now() - agoMs);
  const row = { ...activityRow(), userId: owner.id, createdAt: at, updatedAt: at, clientUpdatedAt: at };
  await db.insert(activities).values(row as never);
  return row;
}

beforeAll(async () => {
  alice = await makeActor('Alice');
  bob = await makeActor('Bob');
});

beforeEach(async () => {
  await db.delete(activities);
  await db.delete(scheduleRules);
});

describe('stamping writes with the server clock', () => {
  it('files the write under the server clock and keeps the device time only for merging', async () => {
    const row = activityRow({ updatedAt: iso(-3_600_000) });
    const before = Date.now();
    await push(alice, { activities: [row] });

    const [stored] = await db.select().from(activities).where(eq(activities.id, row.id as string));
    expect(stored!.updatedAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(stored!.clientUpdatedAt.toISOString()).toBe(row.updatedAt);

    const found = await pulled(alice, 'activities', row.id as string);
    expect(found).toMatchObject({ updatedAt: row.updatedAt });
    expect(found).not.toHaveProperty('clientUpdatedAt');
  });

  it('hands other devices no edit time later than the server\'s own', async () => {
    const row = activityRow({ updatedAt: iso(MAX_CLOCK_AHEAD_MS - 60_000) });
    await push(alice, { activities: [row] });

    const found = await pulled(alice, 'activities', row.id as string);
    expect(Date.parse(found!.updatedAt as string)).toBeLessThanOrEqual(Date.now());
  });

  it('refuses a row from a clock running far ahead', async () => {
    const row = activityRow({ updatedAt: '9999-01-01T00:00:00.000Z' });
    expect((await push(alice, { activities: [row] })).rejected).toEqual({ activities: [row.id] });

    const skewed = activityRow({ updatedAt: iso(MAX_CLOCK_AHEAD_MS + 60_000) });
    expect((await push(alice, { activities: [skewed] })).rejected).toEqual({ activities: [skewed.id] });
    expect((await pull(alice)).changes.activities).toEqual([]);
  });

  it('cannot lock a shared row by claiming a later edit time', async () => {
    const group = await makeGroup(alice, [{ actor: bob }]);
    const rule = ruleRow({ groupId: group, title: 'Original', updatedAt: iso(MAX_CLOCK_AHEAD_MS - 60_000) });
    await push(alice, { scheduleRules: [rule] });
    await tick();

    await push(bob, { scheduleRules: [{ ...rule, title: 'Edited', updatedAt: iso() }] });
    expect(await pulled(alice, 'scheduleRules', rule.id)).toMatchObject({ title: 'Edited' });
  });

  it('never moves createdAt once the row exists, nor lets it start in the future', async () => {
    const row = activityRow({ createdAt: '2026-01-01T00:00:00.000Z' });
    await push(alice, { activities: [row] });
    await push(alice, {
      activities: [{ ...row, name: 'Renamed', createdAt: '2020-01-01T00:00:00.000Z', updatedAt: iso(1) }],
    });
    expect(await pulled(alice, 'activities', row.id)).toMatchObject({
      name: 'Renamed',
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    const early = activityRow({ createdAt: iso(60_000) });
    await push(alice, { activities: [early] });
    const found = await pulled(alice, 'activities', early.id);
    expect(Date.parse(found!.createdAt as string)).toBeLessThanOrEqual(Date.now());
  });

  it('makes a tombstone the server writes itself newer than any device copy', async () => {
    const leaver = await makeActor('Leaver');
    const group = await makeGroup(alice, [{ actor: leaver }]);
    const rule = ruleRow({ groupId: group });
    await push(leaver, { scheduleRules: [rule] });
    const before = await pulled(alice, 'scheduleRules', rule.id as string);

    await deleteAccount(db, leaver.id);

    const after = await pulled(alice, 'scheduleRules', rule.id as string);
    expect(after!.deletedAt).not.toBeNull();
    expect(Date.parse(after!.updatedAt as string)).toBeGreaterThan(Date.parse(before!.updatedAt as string));
  });

  it('dates a tombstone by when the server saw it', async () => {
    const row = activityRow();
    await push(alice, { activities: [row] });
    const before = Date.now();
    await push(alice, { activities: [{ ...row, deletedAt: '2001-01-01T00:00:00.000Z', updatedAt: iso(1) }] });

    const found = await pulled(alice, 'activities', row.id);
    expect(Date.parse(found!.deletedAt as string)).toBeGreaterThanOrEqual(before);
  });
});

describe('the pull cursor', () => {
  it('trails the server clock', async () => {
    const before = Date.now();
    const { cursor } = await pull(alice);
    expect(Date.parse(cursor)).toBeGreaterThanOrEqual(before - PULL_LAG_MS);
    expect(Date.parse(cursor)).toBeLessThanOrEqual(Date.now() - PULL_LAG_MS);
  });

  it('still hands over a write stamped before a pull but committed after it', async () => {
    const { cursor } = await pull(alice);
    const late = await storedActivity(alice, 1000);

    const next = await pull(alice, cursor);
    expect(next.changes.activities?.map((row) => row.id)).toContain(late.id);
  });

  it('leaves out rows older than the cursor', async () => {
    const old = await storedActivity(alice, 60_000);
    const first = await pull(alice);
    expect(first.changes.activities?.map((row) => row.id)).toEqual([old.id]);

    const second = await pull(alice, first.cursor);
    expect(second.changes.activities).toEqual([]);
  });

  it('starts over when a device holds a cursor from the future', async () => {
    const row = await storedActivity(alice, 60_000);
    const { changes } = await pull(alice, '9999-01-01T00:00:00.000Z');
    expect(changes.activities?.map((found) => found.id)).toEqual([row.id]);
  });
});
