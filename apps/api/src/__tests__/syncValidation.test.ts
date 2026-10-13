import { newId } from '@syncday/core';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MAX_PUSH_ROWS } from '../sync/push';
import { isRowError } from '../sync/write';
import {
  activityRow,
  answerRow,
  checklistRow,
  focusRow,
  habitRow,
  logRow,
  makeActor,
  markRow,
  noteRow,
  overrideRow,
  pull,
  pulled,
  push,
  reminderRow,
  resetSync,
  ruleRow,
  settingsRow,
  templateRow,
  type Actor,
} from './support/sync';

let alice: Actor;

beforeAll(async () => {
  alice = await makeActor('Alice');
});

beforeEach(resetSync);

describe('rows the app sends', () => {
  it('pass for every synced table', async () => {
    const rule = ruleRow({ freq: 'weekly', byWeekday: 0b0111110, untilDate: '2026-12-31', notes: 'Bring shoes' });
    const habit = habitRow();
    const changes = {
      activities: [activityRow()],
      scheduleRules: [rule],
      occurrenceOverrides: [overrideRow(rule.id as string, { status: 'cancelled', startMinute: null })],
      checklistItems: [checklistRow(rule.id as string, { doneOn: '2026-10-02', indent: 2 })],
      habits: [habit],
      habitLogs: [logRow(habit.id as string)],
      eventResponses: [answerRow(rule.id as string, null)],
      groupNotes: [noteRow(null)],
      reminders: [reminderRow(rule.id as string, { anchor: 'end', offsetMin: -10080 })],
      userSettings: [settingsRow(alice.id, { briefingMinute: 420 })],
      occurrenceMarks: [markRow(rule.id as string, { outcome: 'skipped' })],
      focusSessions: [focusRow({ ruleId: rule.id })],
      dayTemplates: [templateRow()],
    };

    const reply = await push(alice, changes);
    expect(reply.status).toBe(200);
    expect(reply.rejected).toEqual({});
    expect(Object.values(reply.applied)).toEqual(Array(13).fill(1));

    const line = changes.checklistItems[0]!;
    expect(await pulled(alice, 'checklistItems', line.id as string)).toMatchObject({ indent: 2 });

    const template = changes.dayTemplates[0]!;
    expect(await pulled(alice, 'dayTemplates', template.id as string)).toMatchObject({
      name: 'Workday',
      items: [
        { title: 'Deep work', startMinute: 540, durationMin: 180, priority: 'high', groupId: null },
        { title: null, startMinute: 1080, durationMin: 60, priority: 'none', groupId: null },
      ],
    });
  });

  it('drop fields the server owns and anything unknown', async () => {
    const stranger = await makeActor('Stranger');
    const row = activityRow({ userId: stranger.id, authorId: stranger.id, syncStatus: 'pending', colour: 'x' });
    expect((await push(alice, { activities: [row] })).rejected).toEqual({});

    const found = (await pull(alice)).changes.activities?.find((r) => r.id === row.id);
    expect(found).toMatchObject({ userId: alice.id, authorId: alice.id });
    expect(found).not.toHaveProperty('syncStatus');
    expect(found).not.toHaveProperty('colour');
  });
});

describe('a row out of shape', () => {
  const rule = () => ruleRow();
  const cases: [string, string, () => Record<string, unknown>][] = [
    ['a colour the app does not know', 'activities', () => activityRow({ color: 'chartreuse' })],
    ['an overlong name', 'activities', () => activityRow({ name: 'x'.repeat(81) })],
    ['a fractional duration', 'activities', () => activityRow({ defaultDurationMin: 30.5 })],
    ['an id that is not one', 'activities', () => activityRow({ id: 'not-an-id' })],
    ['an edit time that is not a time', 'activities', () => activityRow({ updatedAt: 'last tuesday' })],
    ['a zero repeat interval', 'scheduleRules', () => ruleRow({ interval: 0 })],
    ['a day that does not exist', 'scheduleRules', () => ruleRow({ startDate: '2026-02-30' })],
    ['a start past midnight', 'scheduleRules', () => ruleRow({ startMinute: 1441 })],
    ['an unknown frequency', 'scheduleRules', () => ruleRow({ freq: 'hourly' })],
    ['an overlong title', 'scheduleRules', () => ruleRow({ title: 'x'.repeat(201) })],
    ['overlong notes', 'scheduleRules', () => ruleRow({ notes: 'x'.repeat(20_001) })],
    ['a made-up activity id', 'scheduleRules', () => ruleRow({ activityId: 'activity-1' })],
    ['an unknown override status', 'occurrenceOverrides', () => overrideRow(newId(), { status: 'moved' })],
    ['an unknown habit unit', 'habits', () => habitRow({ unit: 'litres' })],
    ['a date in the wrong format', 'habitLogs', () => logRow(newId(), { date: '02/10/2026' })],
    ['an answer that is not one', 'eventResponses', () => answerRow(newId(), null, { answer: 'yes' })],
    ['an overlong announcement', 'groupNotes', () => noteRow(null, { text: 'x'.repeat(2001) })],
    ['an overlong checklist line', 'checklistItems', () => checklistRow(newId(), { text: 'x'.repeat(501) })],
    ['a sub-task nested too deep', 'checklistItems', () => checklistRow(newId(), { indent: 4 })],
    ['an unknown reminder anchor', 'reminders', () => reminderRow(newId(), { anchor: 'middle' })],
    ['a weekday past Saturday', 'userSettings', () => settingsRow(alice.id, { weekStart: 7 })],
    ['an unknown outcome', 'occurrenceMarks', () => markRow(newId(), { outcome: 'half' })],
    ['a start that is not a time', 'focusSessions', () => focusRow({ startedAt: 'yesterday' })],
    ['a template plan that lasts no time', 'dayTemplates', () => templateRow({ items: [{ activityId: newId(), startMinute: 540, durationMin: 0 }] })],
    ['a template with too many plans', 'dayTemplates', () => templateRow({ items: Array.from({ length: 61 }, () => ({ activityId: newId(), startMinute: 540, durationMin: 30 })) })],
    ['a template plan with a made-up activity', 'dayTemplates', () => templateRow({ items: [{ activityId: 'gym', startMinute: 540, durationMin: 30 }] })],
  ];

  it.each(cases)('is refused for %s', async (_, table, make) => {
    const bad = make();
    const changes: Record<string, unknown[]> = { activities: [activityRow()] };
    changes[table] = [...(changes[table] ?? []), bad];
    const reply = await push(alice, changes);

    expect(reply.status).toBe(200);
    expect(reply.rejected[table]).toEqual([bad.id]);
    expect(reply.applied.activities).toBe(1);
    expect((await pull(alice)).changes[table]?.find((row) => row.id === bad.id)).toBeUndefined();
  });

  it('is refused on its own when the database will not store it', async () => {
    const bad = rule();
    const reply = await push(alice, { scheduleRules: [{ ...bad, title: 'Nul\u0000byte' }, rule()] });

    expect(reply.status).toBe(200);
    expect(reply.rejected.scheduleRules).toEqual([bad.id]);
    expect(reply.applied.scheduleRules).toBe(1);
  });
});

describe('push size', () => {
  it(`refuses more than ${MAX_PUSH_ROWS} rows in one request`, async () => {
    const rows = Array.from({ length: MAX_PUSH_ROWS + 1 }, () => activityRow());
    expect((await push(alice, { activities: rows })).status).toBe(413);
    expect((await pull(alice)).changes.activities).toEqual([]);
  });
});

describe('isRowError', () => {
  const pgError = (code: string) => Object.assign(new Error('pg'), { code });

  it('blames the row for bad data and broken constraints, even when wrapped', () => {
    expect(isRowError(pgError('23505'))).toBe(true);
    expect(isRowError(pgError('22P02'))).toBe(true);
    expect(isRowError(new Error('query failed', { cause: pgError('23503') }))).toBe(true);
  });

  it('blames the server for everything else', () => {
    expect(isRowError(pgError('08006'))).toBe(false);
    expect(isRowError(pgError('ECONNRESET'))).toBe(false);
    expect(isRowError(new Error('boom'))).toBe(false);
  });
});
