import { beforeEach, describe, expect, it } from 'vitest';
import { makeSegment, resetIds } from '../testing/factories';
import { reviewPeriod } from './review';

beforeEach(resetIds);

const day = (date: string, ...rules: string[]) =>
  [date, rules.map((ruleId) => makeSegment({ ruleId, date, occurrenceDate: date }))] as const;

describe('reviewPeriod', () => {
  const days = new Map([
    day('2026-09-28', 'a', 'b'),
    day('2026-09-29', 'a', 'b', 'c'),
    day('2026-09-30', 'a'),
  ]);
  const marks = new Map([
    ['a:2026-09-28', 'done' as const],
    ['b:2026-09-28', 'skipped' as const],
    ['a:2026-09-29', 'done' as const],
    ['b:2026-09-29', 'done' as const],
  ]);

  it('counts only the days already reached', () => {
    const review = reviewPeriod({ days, marks, focus: [], today: '2026-09-29' });
    expect(review.total).toEqual({ total: 5, done: 3, missed: 1 });
    expect(review.rate).toBe(0.75);
    expect(review.days).toHaveLength(3);
  });

  it('picks the day with the most done', () => {
    expect(reviewPeriod({ days, marks, focus: [], today: '2026-09-30' }).bestDay?.date).toBe('2026-09-29');
  });

  it('adds up focus inside the period only', () => {
    const focus = [
      { date: '2026-09-28', minutes: 25 },
      { date: '2026-09-29', minutes: 50 },
      { date: '2026-10-01', minutes: 99 },
    ];
    expect(reviewPeriod({ days, marks, focus, today: '2026-09-30' }).focusMinutes).toBe(75);
  });

  it('has no rate before anything is settled', () => {
    expect(reviewPeriod({ days, marks: new Map(), focus: [], today: '2026-09-30' }).rate).toBeNull();
  });
});
