import { beforeEach, describe, expect, it } from 'vitest';
import type { Activity, QuietHours } from '../domain';
import { expandRules } from '../recurrence';
import { makeActivity, makeReminder, makeRule, resetIds } from '../testing/factories';
import { SCHEDULE_BUDGET, planFingerprint, planNotifications, type PlanInput } from './plan';

beforeEach(resetIds);

const TZ = 'Europe/Prague';
const NOW = new Date('2026-08-24T06:00:00.000Z');

const work: Activity = makeActivity({ id: 'activity-work', name: 'Work' });

const quietOff: QuietHours = { enabled: false, fromMinute: 1320, toMinute: 480 };

function plan(overrides: Partial<PlanInput> = {}) {
  const rule = makeRule({
    id: 'rule-work',
    activityId: 'activity-work',
    freq: 'daily',
    startMinute: 540,
    durationMin: 210,
    startDate: '2026-08-24',
  });

  return planNotifications({
    occurrences: expandRules([rule], [], { from: '2026-08-24', to: '2026-08-31' }),
    reminders: [],
    activities: new Map([[work.id, work]]),
    defaultReminders: [{ anchor: 'start', offsetMin: -5 }],
    quietHours: quietOff,
    timeZone: TZ,
    now: NOW,
    ...overrides,
  });
}

describe('planNotifications', () => {
  it('fires the configured lead time before the block', () => {
    const [first] = plan();
    expect(first?.fireAt.toISOString()).toBe('2026-08-24T06:55:00.000Z');
    expect(first?.title).toBe('Work');
    expect(first?.body).toBe('Starts in 5 min · 09:00');
  });

  it('drops moments that already passed', () => {
    const later = plan({ now: new Date('2026-08-24T20:00:00.000Z') });
    expect(later[0]?.fireAt.toISOString()).toBe('2026-08-25T06:55:00.000Z');
  });

  it('prefers per-rule reminders over the global default', () => {
    const reminders = [
      makeReminder({ ruleId: 'rule-work', anchor: 'start', offsetMin: -30 }),
      makeReminder({ ruleId: 'rule-work', anchor: 'end', offsetMin: 0 }),
    ];
    const result = plan({ reminders });

    expect(result[0]?.body).toBe('Starts in 30 min · 09:00');
    expect(result[1]?.body).toBe('Ending now · 09:00');
  });

  it('ignores disabled and deleted reminders', () => {
    const reminders = [
      makeReminder({ ruleId: 'rule-work', offsetMin: -30, enabled: false }),
      makeReminder({ ruleId: 'rule-work', offsetMin: -45, deletedAt: '2026-08-01T00:00:00Z' }),
    ];
    expect(plan({ reminders })[0]?.body).toBe('Starts in 5 min · 09:00');
  });

  it('skips blocks whose activity was deleted', () => {
    const deleted = makeActivity({ id: 'activity-work', deletedAt: '2026-08-01T00:00:00.000Z' });
    expect(plan({ activities: new Map([[deleted.id, deleted]]) })).toEqual([]);
  });

  it('suppresses reminders inside quiet hours', () => {
    const quietHours: QuietHours = { enabled: true, fromMinute: 480, toMinute: 600 };
    expect(plan({ quietHours })).toEqual([]);
  });

  it('handles a quiet window that wraps past midnight', () => {
    const quietHours: QuietHours = { enabled: true, fromMinute: 1320, toMinute: 560 };
    expect(plan({ quietHours })).toEqual([]);
  });

  it('holds the wall-clock lead time across a DST change', () => {
    const rule = makeRule({
      id: 'rule-work',
      activityId: 'activity-work',
      freq: 'daily',
      startMinute: 540,
      startDate: '2026-10-24',
    });
    const result = planNotifications({
      occurrences: expandRules([rule], [], { from: '2026-10-24', to: '2026-10-26' }),
      reminders: [],
      activities: new Map([[work.id, work]]),
      defaultReminders: [{ anchor: 'start', offsetMin: -5 }],
      quietHours: quietOff,
      timeZone: TZ,
      now: new Date('2026-10-24T00:00:00.000Z'),
    });

    expect(result.map((n) => n.fireAt.toISOString())).toEqual([
      '2026-10-24T06:55:00.000Z',
      '2026-10-25T07:55:00.000Z',
      '2026-10-26T07:55:00.000Z',
    ]);
  });
});

describe('the iOS pending-notification cap', () => {
  const many = () => {
    const rules = Array.from({ length: 12 }, (_, index) =>
      makeRule({
        id: `rule-${index}`,
        activityId: 'activity-work',
        freq: 'daily',
        startMinute: 60 + index * 60,
        durationMin: 30,
        startDate: '2026-08-24',
      }),
    );
    return expandRules(rules, [], { from: '2026-08-24', to: '2026-09-30' });
  };

  it('never exceeds the budget', () => {
    const result = plan({ occurrences: many() });
    expect(result).toHaveLength(SCHEDULE_BUDGET);
  });

  it('keeps the nearest moments and returns them in order', () => {
    const result = plan({ occurrences: many() });
    const times = result.map((n) => n.fireAt.getTime());

    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times.every((time) => time > NOW.getTime())).toBe(true);
  });

  it('honours an explicit smaller budget', () => {
    expect(plan({ occurrences: many(), budget: 8 })).toHaveLength(8);
  });
});

describe('planFingerprint', () => {
  it('is stable for an unchanged plan', () => {
    expect(planFingerprint(plan())).toBe(planFingerprint(plan()));
  });

  it('changes when a fire time moves', () => {
    const shifted = plan({
      defaultReminders: [{ anchor: 'start', offsetMin: -15 }],
    });
    expect(planFingerprint(plan())).not.toBe(planFingerprint(shifted));
  });

  it('distinguishes an empty plan', () => {
    expect(planFingerprint([])).not.toBe(planFingerprint(plan()));
  });
});
