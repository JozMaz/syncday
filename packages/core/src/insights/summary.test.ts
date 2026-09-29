import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../domain';
import { dailyAverage, summariseByActivity } from './summary';

const occurrence = (activityId: string, durationMin: number): Occurrence => ({
  key: `${activityId}:${durationMin}`,
  ruleId: 'r1',
  activityId,
  date: '2026-08-24',
  startMinute: 540,
  durationMin,
  title: null,
  priority: 'none',
  notes: null,
  groupId: null,
  authorId: null,
  assigneeId: null,
  isOverridden: false,
});

describe('summariseByActivity', () => {
  it('adds up minutes per activity', () => {
    const summary = summariseByActivity([
      occurrence('work', 120),
      occurrence('gym', 60),
      occurrence('work', 60),
    ]);
    expect(summary.totals).toEqual([
      { activityId: 'work', minutes: 180, share: 0.75 },
      { activityId: 'gym', minutes: 60, share: 0.25 },
    ]);
    expect(summary.totalMinutes).toBe(240);
  });

  it('names the busiest activity', () => {
    const summary = summariseByActivity([occurrence('sleep', 480), occurrence('work', 240)]);
    expect(summary.busiestActivityId).toBe('sleep');
  });

  it('handles an empty range without dividing by zero', () => {
    expect(summariseByActivity([])).toEqual({
      totals: [],
      totalMinutes: 0,
      busiestActivityId: null,
    });
  });

  it('ignores zero-length blocks', () => {
    const summary = summariseByActivity([occurrence('work', 0), occurrence('gym', 30)]);
    expect(summary.totals.map((total) => total.activityId)).toEqual(['gym']);
    expect(summary.totalMinutes).toBe(30);
  });

  it('shares always add up to the whole', () => {
    const summary = summariseByActivity([
      occurrence('a', 50),
      occurrence('b', 30),
      occurrence('c', 20),
    ]);
    const sum = summary.totals.reduce((acc, total) => acc + total.share, 0);
    expect(sum).toBeCloseTo(1);
  });

  it('breaks ties predictably', () => {
    const summary = summariseByActivity([occurrence('b', 60), occurrence('a', 60)]);
    expect(summary.totals.map((total) => total.activityId)).toEqual(['a', 'b']);
  });
});

describe('dailyAverage', () => {
  it('divides across the range', () => {
    expect(dailyAverage(700, 7)).toBe(100);
  });

  it('rounds to whole minutes', () => {
    expect(dailyAverage(100, 3)).toBe(33);
  });

  it('refuses to divide by zero', () => {
    expect(dailyAverage(100, 0)).toBe(0);
  });
});
