import { describe, expect, it } from 'vitest';
import { makeHabit } from '../testing/habits';
import { weekdayMask } from '../time';
import { isHabitDue } from './schedule';
import { bestStreak, currentStreak } from './streak';

// 2026-09-21 is a Monday.
const mwf = makeHabit({ target: 1, byWeekday: weekdayMask(1, 3, 5) });
const met = (...dates: string[]) => new Map(dates.map((date) => [date, 1]));

describe('isHabitDue', () => {
  it('is due every day without a mask, or with an empty one', () => {
    expect(isHabitDue(makeHabit({ byWeekday: null }), '2026-09-22')).toBe(true);
    expect(isHabitDue(makeHabit({ byWeekday: 0 }), '2026-09-22')).toBe(true);
  });

  it('follows the chosen weekdays', () => {
    expect(isHabitDue(mwf, '2026-09-21')).toBe(true);
    expect(isHabitDue(mwf, '2026-09-22')).toBe(false);
  });
});

describe('streaks on chosen days', () => {
  it('passes over the days a habit is not set for', () => {
    const totals = met('2026-09-21', '2026-09-23', '2026-09-25', '2026-09-28');
    expect(currentStreak(mwf, totals, '2026-09-29')).toBe(4);
    expect(bestStreak(mwf, totals)).toBe(4);
  });

  it('still breaks at a due day that was missed', () => {
    const totals = met('2026-09-21', '2026-09-25', '2026-09-28');
    expect(currentStreak(mwf, totals, '2026-09-29')).toBe(2);
    expect(bestStreak(mwf, totals)).toBe(2);
  });

  it('does not count a day it was not set for', () => {
    expect(currentStreak(mwf, met('2026-09-22'), '2026-09-22')).toBe(0);
  });
});
