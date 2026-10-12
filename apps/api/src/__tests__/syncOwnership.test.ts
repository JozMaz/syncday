import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { scheduleRules, userSettings } from '../db/schema';
import {
  db,
  iso,
  makeActor,
  makeGroup,
  pulled,
  push,
  resetSync,
  ruleRow,
  settingsRow,
  type Actor,
} from './support/sync';

let owner: Actor;
let member: Actor;
let stranger: Actor;

beforeAll(async () => {
  owner = await makeActor('Owner');
  member = await makeActor('Member');
  stranger = await makeActor('Stranger');
});

beforeEach(resetSync);

const titleOf = async (id: string) =>
  (await db.select({ title: scheduleRules.title }).from(scheduleRules).where(eq(scheduleRules.id, id)))[0]?.title;

describe('a personal row without an author', () => {
  it('stays its owner\'s alone', async () => {
    const row = ruleRow({ title: 'Mine' });
    const { createdAt: _c, updatedAt: _u, deletedAt: _d, ...stored } = row;
    await db.insert(scheduleRules).values({ ...stored, userId: owner.id, authorId: null } as never);

    const reply = await push(stranger, { scheduleRules: [{ ...row, title: 'Taken', updatedAt: iso(1) }] });
    expect(reply.rejected).toEqual({ scheduleRules: [row.id] });
    expect(await titleOf(row.id as string)).toBe('Mine');
  });
});

describe('moving a row between groups', () => {
  async function memberEvent() {
    const group = await makeGroup(owner, [{ actor: member }]);
    const other = await makeGroup(member);
    const row = ruleRow({ groupId: group, title: 'Practice' });
    await push(member, { scheduleRules: [row] });
    return { group, other, row };
  }

  it('lets another writer edit it in place', async () => {
    const { group, row } = await memberEvent();
    const reply = await push(owner, { scheduleRules: [{ ...row, title: 'Moved to 6', updatedAt: iso(1) }] });
    expect(reply.rejected).toEqual({});
    expect(await pulled(member, 'scheduleRules', row.id as string)).toMatchObject({ title: 'Moved to 6', groupId: group });
  });

  it('keeps anyone but its owner from taking it out of the group', async () => {
    const { group, row } = await memberEvent();
    const reply = await push(owner, { scheduleRules: [{ ...row, groupId: null, updatedAt: iso(1) }] });
    expect(reply.rejected).toEqual({ scheduleRules: [row.id] });
    expect(await pulled(member, 'scheduleRules', row.id as string)).toMatchObject({ groupId: group });
  });

  it('lets its owner move it to another group they write in', async () => {
    const { other, row } = await memberEvent();
    const reply = await push(member, { scheduleRules: [{ ...row, groupId: other, updatedAt: iso(1) }] });
    expect(reply.rejected).toEqual({});
    expect(await pulled(member, 'scheduleRules', row.id as string)).toMatchObject({ groupId: other });
  });

  it('still lets another writer delete it', async () => {
    const { row } = await memberEvent();
    const reply = await push(owner, { scheduleRules: [{ ...row, deletedAt: iso(), updatedAt: iso(1) }] });
    expect(reply.rejected).toEqual({});
  });
});

describe('settings', () => {
  it('are filed under the caller, whatever id the device sends', async () => {
    await push(stranger, { userSettings: [settingsRow(owner.id, { themeMode: 'light' })] });
    await push(owner, { userSettings: [settingsRow(owner.id, { themeMode: 'dark', updatedAt: iso(1) })] });

    const stored = new Map((await db.select().from(userSettings)).map((row) => [row.id, row]));
    expect(stored.size).toBe(2);
    expect(stored.get(owner.id)).toMatchObject({ userId: owner.id, themeMode: 'dark' });
    expect(stored.get(stranger.id)).toMatchObject({ userId: stranger.id, themeMode: 'light' });
  });
});
