import { beforeEach, describe, expect, it } from 'vitest';
import { makeOverride, makeRule, resetIds } from '../testing/factories';
import { weekdayMask } from '../time';
import { expandDay, expandRules } from './expand';

beforeEach(resetIds);

const dates = (occurrences: { date: string }[]) => occurrences.map((o) => o.date);

describe('expandRules', () => {
  it('materialises a one-off rule only on its own date', () => {
    const rule = makeRule({ startDate: '2026-08-24' });
    const found = expandRules([rule], [], { from: '2026-08-20', to: '2026-08-30' });
    expect(dates(found)).toEqual(['2026-08-24']);
  });

  it('repeats daily and respects untilDate', () => {
    const rule = makeRule({ freq: 'daily', startDate: '2026-08-24', untilDate: '2026-08-26' });
    const found = expandRules([rule], [], { from: '2026-08-24', to: '2026-08-31' });
    expect(dates(found)).toEqual(['2026-08-24', '2026-08-25', '2026-08-26']);
  });

  it('honours a daily interval', () => {
    const rule = makeRule({ freq: 'daily', interval: 3, startDate: '2026-08-24' });
    const found = expandRules([rule], [], { from: '2026-08-24', to: '2026-09-02' });
    expect(dates(found)).toEqual(['2026-08-24', '2026-08-27', '2026-08-30', '2026-09-02']);
  });

  it('fires weekly on selected weekdays only', () => {
    const rule = makeRule({
      freq: 'weekly',
      byWeekday: weekdayMask(1, 2, 3, 4, 5),
      startDate: '2026-08-24',
    });
    const found = expandRules([rule], [], { from: '2026-08-24', to: '2026-08-30' });
    expect(dates(found)).toEqual([
      '2026-08-24',
      '2026-08-25',
      '2026-08-26',
      '2026-08-27',
      '2026-08-28',
    ]);
  });

  it('anchors a two-week interval to whole ISO weeks', () => {
    const rule = makeRule({
      freq: 'weekly',
      interval: 2,
      byWeekday: weekdayMask(1),
      startDate: '2026-08-24',
    });
    const found = expandRules([rule], [], { from: '2026-08-24', to: '2026-09-30' });
    expect(dates(found)).toEqual(['2026-08-24', '2026-09-07', '2026-09-21']);
  });

  it('skips months that have no 31st rather than sliding to the 1st', () => {
    const rule = makeRule({ freq: 'monthly', byMonthDay: 31, startDate: '2026-01-31' });
    const found = expandRules([rule], [], { from: '2026-01-01', to: '2026-06-30' });
    expect(dates(found)).toEqual(['2026-01-31', '2026-03-31', '2026-05-31']);
  });

  it('keeps the wall-clock start across a daylight saving transition', () => {
    const rule = makeRule({ freq: 'daily', startMinute: 540, startDate: '2026-03-27' });
    const found = expandRules([rule], [], { from: '2026-03-27', to: '2026-03-30' });
    expect(found.every((o) => o.startMinute === 540)).toBe(true);
    expect(found).toHaveLength(4);
  });

  it('ignores soft-deleted rules', () => {
    const rule = makeRule({ freq: 'daily', deletedAt: '2026-08-25T00:00:00.000Z' });
    expect(expandRules([rule], [], { from: '2026-08-24', to: '2026-08-30' })).toEqual([]);
  });

  it('sorts by date then start time', () => {
    const evening = makeRule({ id: 'rule-evening', freq: 'daily', startMinute: 1200 });
    const morning = makeRule({ id: 'rule-morning', freq: 'daily', startMinute: 420 });
    const found = expandRules([evening, morning], [], { from: '2026-08-24', to: '2026-08-25' });
    expect(found.map((o) => o.startMinute)).toEqual([420, 1200, 420, 1200]);
  });
});

describe('overrides', () => {
  it('removes a cancelled occurrence and leaves the rest intact', () => {
    const rule = makeRule({ id: 'rule-1', freq: 'daily' });
    const override = makeOverride({
      ruleId: 'rule-1',
      occurrenceDate: '2026-08-26',
      status: 'cancelled',
    });
    const found = expandRules([rule], [override], { from: '2026-08-24', to: '2026-08-27' });
    expect(dates(found)).toEqual(['2026-08-24', '2026-08-25', '2026-08-27']);
  });

  it('reshapes only the overridden day', () => {
    const rule = makeRule({ id: 'rule-1', freq: 'daily', startMinute: 1320, durationMin: 600 });
    const override = makeOverride({
      ruleId: 'rule-1',
      occurrenceDate: '2026-08-25',
      startMinute: 1320,
      durationMin: 420,
    });
    const found = expandRules([rule], [override], { from: '2026-08-24', to: '2026-08-26' });

    expect(found.map((o) => o.durationMin)).toEqual([600, 420, 600]);
    expect(found.map((o) => o.isOverridden)).toEqual([false, true, false]);
  });

  it('can swap the activity for a single day', () => {
    const rule = makeRule({ id: 'rule-1', freq: 'daily', activityId: 'activity-work' });
    const override = makeOverride({
      ruleId: 'rule-1',
      occurrenceDate: '2026-08-25',
      activityId: 'activity-gym',
    });
    const found = expandDay([rule], [override], '2026-08-25');
    expect(found[0]?.activityId).toBe('activity-gym');
  });

  it('ignores soft-deleted overrides', () => {
    const rule = makeRule({ id: 'rule-1', freq: 'daily' });
    const override = makeOverride({
      ruleId: 'rule-1',
      occurrenceDate: '2026-08-25',
      status: 'cancelled',
      deletedAt: '2026-08-25T10:00:00.000Z',
    });
    expect(expandDay([rule], [override], '2026-08-25')).toHaveLength(1);
  });
});

describe('blocks spanning midnight', () => {
  const sleep = makeRule({
    id: 'rule-sleep',
    freq: 'daily',
    startMinute: 1320,
    durationMin: 600,
    startDate: '2026-08-20',
  });

  it("reaches back to the previous day's block", () => {
    const found = expandDay([sleep], [], '2026-08-25');
    expect(dates(found)).toEqual(['2026-08-24', '2026-08-25']);
  });

  it('does not reach back further than the longest block', () => {
    const short = makeRule({ freq: 'daily', startMinute: 540, durationMin: 60 });
    const found = expandDay([short], [], '2026-08-25');
    expect(dates(found)).toEqual(['2026-08-25']);
  });
});

describe('expandRules priority', () => {
  const day = '2026-08-24';

  it('takes the rule priority', () => {
    const rule = makeRule({ id: 'r', priority: 'high' });
    expect(expandDay([rule], [], day)[0]?.priority).toBe('high');
  });

  it('lets an override raise or clear it for one day', () => {
    const rule = makeRule({ id: 'r', priority: 'high' });
    const cleared = makeOverride({ ruleId: 'r', occurrenceDate: day, priority: 'none' });
    expect(expandDay([rule], [cleared], day)[0]?.priority).toBe('none');

    const inherited = makeOverride({ ruleId: 'r', occurrenceDate: day, title: 'x' });
    expect(expandDay([rule], [inherited], day)[0]?.priority).toBe('high');
  });
});
