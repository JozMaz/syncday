import { describe, expect, it } from 'vitest';
import { makeHabit, makeLog } from '../testing/habits';
import { formatAmount, formatStep } from './format';
import { dailyTotals, isGoalMet, lastLogMinute, progressOf } from './progress';
import { bestStreak, currentStreak } from './streak';

describe('daily totals', () => {
  it('adds up logs per day and skips undone ones', () => {
    const totals = dailyTotals(
      [
        makeLog({ amount: 250 }),
        makeLog({ amount: 500 }),
        makeLog({ amount: 250, deletedAt: 'x' }),
        makeLog({ amount: 250, date: '2026-09-28' }),
        makeLog({ amount: 999, habitId: 'other' }),
      ],
      'water',
    );
    expect(totals.get('2026-09-29')).toBe(750);
    expect(totals.get('2026-09-28')).toBe(250);
  });

  it('caps progress at the goal', () => {
    const habit = makeHabit();
    expect(progressOf(habit, 1000)).toBe(0.5);
    expect(progressOf(habit, 3000)).toBe(1);
    expect(isGoalMet(habit, 2000)).toBe(true);
  });

  it('finds the latest log of the day', () => {
    const logs = [makeLog({ minute: 600 }), makeLog({ minute: 720 }), makeLog({ minute: 800, deletedAt: 'x' })];
    expect(lastLogMinute(logs, 'water', '2026-09-29')).toBe(720);
    expect(lastLogMinute(logs, 'water', '2026-09-30')).toBeNull();
  });
});

describe('streaks', () => {
  const habit = makeHabit({ target: 1000 });
  const totals = new Map([
    ['2026-09-24', 1000],
    ['2026-09-25', 1000],
    ['2026-09-26', 200],
    ['2026-09-27', 1000],
    ['2026-09-28', 1200],
  ]);

  it('counts back from yesterday while today is still going', () => {
    expect(currentStreak(habit, totals, '2026-09-29')).toBe(2);
  });

  it('includes today once met', () => {
    const withToday = new Map([...totals, ['2026-09-29', 1000]]);
    expect(currentStreak(habit, withToday, '2026-09-29')).toBe(3);
  });

  it('is zero after a missed yesterday', () => {
    expect(currentStreak(habit, totals, '2026-09-30')).toBe(0);
  });

  it('remembers the longest run', () => {
    expect(bestStreak(habit, totals)).toBe(2);
  });
});

describe('formatting', () => {
  it('switches millilitres to litres from a litre up', () => {
    expect(formatAmount(250, 'ml')).toBe('250 ml');
    expect(formatAmount(2000, 'ml')).toBe('2 L');
    expect(formatAmount(1250, 'ml')).toBe('1.25 L');
    expect(formatStep(250, 'ml')).toBe('+250 ml');
  });
});
