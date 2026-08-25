import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysInMonth,
  diffDays,
  diffMonths,
  eachDate,
  isLocalDate,
  startOfIsoWeek,
  weekdayOf,
} from './date';

describe('LocalDate arithmetic', () => {
  it('rejects shaped-but-impossible dates', () => {
    expect(isLocalDate('2026-02-30')).toBe(false);
    expect(isLocalDate('2026-13-01')).toBe(false);
    expect(isLocalDate('2026-02-28')).toBe(true);
  });

  it('crosses month and year boundaries', () => {
    expect(addDays('2026-08-31', 1)).toBe('2026-09-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('is unaffected by daylight saving transitions', () => {
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
    expect(diffDays('2026-10-24', '2026-10-26')).toBe(2);
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
  });

  it('handles leap years', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('anchors weeks to Monday', () => {
    expect(startOfIsoWeek('2026-08-24')).toBe('2026-08-24');
    expect(startOfIsoWeek('2026-08-23')).toBe('2026-08-17');
    expect(weekdayOf('2026-08-23')).toBe(0);
    expect(weekdayOf('2026-08-24')).toBe(1);
  });

  it('counts months ignoring the day component', () => {
    expect(diffMonths('2026-01-31', '2026-03-01')).toBe(2);
    expect(diffMonths('2026-12-01', '2027-01-01')).toBe(1);
  });

  it('enumerates inclusive ranges', () => {
    expect(eachDate('2026-08-24', '2026-08-26')).toEqual([
      '2026-08-24',
      '2026-08-25',
      '2026-08-26',
    ]);
    expect(eachDate('2026-08-24', '2026-08-24')).toHaveLength(1);
  });
});
