import { newId } from '@syncday/core';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { groupNotes, habitLogs, habits } from '../db/schema';
import {
  answerRow,
  db,
  habitRow,
  iso,
  logRow,
  makeActor,
  makeGroup,
  noteRow,
  push,
  resetSync,
  type Actor,
} from './support/sync';

let member: Actor;

beforeAll(async () => {
  member = await makeActor('Member');
});

beforeEach(resetSync);

/** Answers, announcements and shared goals in a group ride on its owner's plan. */
async function groupOn(plan: 'free' | 'pro') {
  const owner = await makeActor('Owner', plan);
  return { owner, group: await makeGroup(owner, [{ actor: member }]) };
}

describe('Pro group features', () => {
  it('are refused in a group whose owner is not on Pro', async () => {
    const { owner, group } = await groupOn('free');
    const note = noteRow(group);
    const answer = answerRow(newId(), group);
    const habit = habitRow({ groupId: group });

    expect((await push(owner, { groupNotes: [note], habits: [habit] })).rejected).toEqual({
      groupNotes: [note.id],
      habits: [habit.id],
    });
    expect((await push(member, { eventResponses: [answer] })).rejected).toEqual({ eventResponses: [answer.id] });
  });

  it('are open in a Pro group', async () => {
    const { owner, group } = await groupOn('pro');
    const reply = await push(owner, { groupNotes: [noteRow(group)], habits: [habitRow({ groupId: group })] });
    expect(reply.rejected).toEqual({});
    expect((await push(member, { eventResponses: [answerRow(newId(), group)] })).rejected).toEqual({});
  });

  it('can still be deleted, and personal ones are unaffected, once Pro lapses', async () => {
    const { owner, group } = await groupOn('free');
    const note = noteRow(group);
    await db.insert(groupNotes).values({
      id: note.id as string,
      userId: owner.id,
      authorId: owner.id,
      groupId: group,
      text: 'Old news',
    });

    const reply = await push(owner, {
      groupNotes: [{ ...note, deletedAt: iso(), updatedAt: iso(1) }],
      habits: [habitRow()],
    });
    expect(reply.rejected).toEqual({});
  });

  it('keep shared goals loggable after the owner lapses, as the app does', async () => {
    const { owner, group } = await groupOn('free');
    const habit = habitRow({ groupId: group });
    const { createdAt: _c, updatedAt: _u, deletedAt: _d, ...stored } = habit;
    await db.insert(habits).values({ ...stored, userId: owner.id, authorId: owner.id } as never);

    const log = logRow(habit.id as string);
    expect((await push(member, { habitLogs: [log] })).rejected).toEqual({});
    expect(await db.select().from(habitLogs)).toHaveLength(1);
  });
});
