import { describe, expect, it } from 'vitest';
import type { QuietHours } from '../domain';
import { makeHabit, makeLog } from '../testing/habits';
import { toInstant } from '../time';
import { habitCategoryId, planHabitReminders } from './reminders';

const TZ = 'Europe/Prague';
const quietOff: QuietHours = { enabled: false, fromMinute: 1320, toMinute: 480 };
const at = (date: string, minute: number) => toInstant(date, minute, TZ);
const minutes = (plan: { fireAt: Date }[], date: string) =>
  plan
    .filter((n) => n.fireAt.getTime() < at(date, 1440).getTime() && n.fireAt >= at(date, 0))
    .map((n) => {
      const local = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(n.fireAt);
      const [h, m] = local.split(':').map(Number);
      return h! * 60 + m!;
    });

const plan = (overrides: Partial<Parameters<typeof planHabitReminders>[0]> = {}) =>
  planHabitReminders({
    habits: [makeHabit()],
    logs: [],
    now: at('2026-09-29', 420),
    timeZone: TZ,
    quietHours: quietOff,
    ...overrides,
  });

describe('planHabitReminders', () => {
  it('fires through the window on a fixed step when nothing is logged', () => {
    expect(minutes(plan(), '2026-09-29')).toEqual([480, 570, 660, 750, 840, 930, 1020, 1110, 1200]);
  });

  it('paces today off the last log', () => {
    const logs = [makeLog({ minute: 615 })];
    const today = minutes(plan({ logs, now: at('2026-09-29', 620) }), '2026-09-29');
    expect(today[0]).toBe(705);
  });

  it('goes quiet for the rest of today once the goal is met', () => {
    const logs = [makeLog({ amount: 2000, minute: 600 })];
    const result = plan({ logs, now: at('2026-09-29', 620) });
    expect(minutes(result, '2026-09-29')).toEqual([]);
    expect(minutes(result, '2026-09-30').length).toBeGreaterThan(0);
  });

  it('never plans past the horizon', () => {
    const result = plan({ horizonHours: 12 });
    const limit = at('2026-09-29', 420).getTime() + 12 * 3_600_000;
    expect(result.every((n) => n.fireAt.getTime() <= limit)).toBe(true);
  });

  it('respects quiet hours', () => {
    const quietHours = { enabled: true, fromMinute: 720, toMinute: 900 };
    const today = minutes(plan({ quietHours }), '2026-09-29');
    expect(today.some((m) => m >= 720 && m < 900)).toBe(false);
  });

  it('skips habits without reminders or that are archived', () => {
    expect(plan({ habits: [makeHabit({ remindEveryMin: null })] })).toEqual([]);
    expect(plan({ habits: [makeHabit({ isArchived: true })] })).toEqual([]);
  });

  it('carries a log action sized to the glass', () => {
    const [first] = plan();
    expect(first?.categoryId).toBe(habitCategoryId(makeHabit()));
    expect(first?.data).toEqual({ habitId: 'water', amount: '250' });
  });

  it('stays quiet on days the habit is not set for', () => {
    // 2026-09-29 is a Tuesday and 2026-09-30 a Wednesday.
    const tuesdays = makeHabit({ byWeekday: 1 << 2 });
    const planned = plan({ habits: [tuesdays] });
    expect(minutes(planned, '2026-09-29').length).toBeGreaterThan(0);
    expect(minutes(planned, '2026-09-30')).toEqual([]);
  });
});
