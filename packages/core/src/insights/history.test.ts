import { describe, expect, it } from 'vitest';
import type { MarkOutcome, Occurrence } from '../domain';
import { overrideKey } from '../domain';
import { occurrenceHistory } from './history';

const occurrence = (date: string): Occurrence => ({
  key: `r1:${date}`,
  ruleId: 'r1',
  activityId: 'a1',
  date,
  startMinute: 540,
  durationMin: 60,
  title: null,
  notes: null,
  priority: 'none',
  isOverridden: false,
  groupId: null,
  authorId: null,
  assigneeId: null,
});

const marks = (entries: Record<string, MarkOutcome>) =>
  new Map(Object.entries(entries).map(([date, mark]) => [overrideKey('r1', date), mark]));

const now = { date: '2026-09-10', minute: 570 };

describe('occurrenceHistory', () => {
  it('counts an unmarked past occurrence as missed', () => {
    const history = occurrenceHistory([occurrence('2026-09-08')], marks({}), now);
    expect(history.entries).toEqual([{ date: '2026-09-08', state: 'missed' }]);
    expect(history.doneRate).toBe(0);
  });

  it('leaves out one still running or ahead unless it is marked', () => {
    const today = occurrence('2026-09-10');
    const tomorrow = occurrence('2026-09-11');
    expect(occurrenceHistory([today, tomorrow], marks({}), now).entries).toEqual([]);
    expect(
      occurrenceHistory([today], marks({ '2026-09-10': 'done' }), now).entries,
    ).toEqual([{ date: '2026-09-10', state: 'done' }]);
  });

  it('keeps a streak through a skip but ends it at a miss', () => {
    const history = occurrenceHistory(
      ['2026-09-05', '2026-09-06', '2026-09-07', '2026-09-08', '2026-09-09'].map(occurrence),
      marks({ '2026-09-06': 'done', '2026-09-07': 'done', '2026-09-08': 'skipped', '2026-09-09': 'done' }),
      now,
    );
    expect(history.streak).toBe(3);
    expect(history.doneRate).toBe(0.75);
  });

  it('keeps only the most recent entries', () => {
    const dates = Array.from({ length: 5 }, (_, day) => `2026-09-0${day + 1}`);
    const history = occurrenceHistory(dates.map(occurrence), marks({}), now, 3);
    expect(history.entries.map((entry) => entry.date)).toEqual(dates.slice(-3));
  });

  it('has no rate before anything has happened', () => {
    expect(occurrenceHistory([], marks({}), now).doneRate).toBeNull();
  });
});
