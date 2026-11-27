import { describe, expect, it } from 'vitest';
import { parseRange, rangeOf } from '../routes/admin/stats/range';

const now = new Date('2026-11-27T15:00:00Z');

describe('admin stats range', () => {
  it('counts back whole days for a week and a month, ending today', () => {
    const week = rangeOf(7, now);
    expect(week.dayList).toHaveLength(7);
    expect(week.dayList[0]).toBe('2026-11-21');
    expect(week.dayList.at(-1)).toBe('2026-11-27');
    expect(week.previousStart.toISOString().slice(0, 10)).toBe('2026-11-14');
  });

  it('starts a quarter on a Monday, thirteen weeks back', () => {
    const quarter = rangeOf(90, now);
    expect(new Date(`${quarter.dayList[0]}T00:00:00Z`).getUTCDay()).toBe(1);
    expect(quarter.dayList[0]).toBe('2026-08-31');
    expect(quarter.dayList.at(-1)).toBe('2026-11-27');
  });

  it('starts a year on the first of the month, twelve months with this one', () => {
    const year = rangeOf(365, now);
    expect(year.dayList[0]).toBe('2025-12-01');
    expect(new Set(year.dayList.map((day) => day.slice(0, 7))).size).toBe(12);
  });

  it('takes only the ranges it offers', () => {
    expect(parseRange(undefined)).toBe(30);
    expect(parseRange('90')).toBe(90);
    expect(parseRange('12')).toBeNull();
  });
});
