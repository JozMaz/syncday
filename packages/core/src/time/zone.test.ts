import { describe, expect, it } from 'vitest';
import { minuteOfDayIn, todayIn, toInstant } from './zone';

const PRAGUE = 'Europe/Prague';

function pragueClock(instant: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: PRAGUE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);
}

describe('toInstant', () => {
  it('preserves wall-clock time across the spring-forward day', () => {
    expect(pragueClock(toInstant('2026-03-28', 540, PRAGUE))).toBe('09:00');
    expect(pragueClock(toInstant('2026-03-29', 540, PRAGUE))).toBe('09:00');
    expect(pragueClock(toInstant('2026-03-30', 540, PRAGUE))).toBe('09:00');
  });

  it('preserves wall-clock time across the fall-back day', () => {
    expect(pragueClock(toInstant('2026-10-24', 540, PRAGUE))).toBe('09:00');
    expect(pragueClock(toInstant('2026-10-25', 540, PRAGUE))).toBe('09:00');
    expect(pragueClock(toInstant('2026-10-26', 540, PRAGUE))).toBe('09:00');
  });

  it('resolves forward when the wall-clock time does not exist', () => {
    const instant = toInstant('2026-03-29', 150, PRAGUE);
    expect(pragueClock(instant)).toBe('03:00');
  });

  it('rolls negative minutes into the previous day', () => {
    const instant = toInstant('2026-08-24', -30, PRAGUE);
    expect(pragueClock(instant)).toBe('23:30');
    expect(todayIn(PRAGUE, instant)).toBe('2026-08-23');
  });

  it('rolls minutes beyond midnight into the next day', () => {
    const instant = toInstant('2026-08-24', 1500, PRAGUE);
    expect(pragueClock(instant)).toBe('01:00');
    expect(todayIn(PRAGUE, instant)).toBe('2026-08-25');
  });

  it('reports the minute of day it was built from', () => {
    const instant = toInstant('2026-08-24', 765, PRAGUE);
    expect(minuteOfDayIn(PRAGUE, instant)).toBe(765);
  });
});
