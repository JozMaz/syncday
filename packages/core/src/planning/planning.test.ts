import { beforeEach, describe, expect, it } from 'vitest';
import type { Occurrence } from '../domain';
import { makeActivity, makeSegment, resetIds } from '../testing/factories';
import { toInstant } from '../time';
import { planDigests } from './digest';
import { suggestForGap } from './fillGap';
import { planRollover, unfinishedOn } from './rollover';

beforeEach(resetIds);

const occurrence = (activityId: string, startMinute: number): Occurrence => ({
  key: `${activityId}:${startMinute}`,
  ruleId: 'r',
  activityId,
  date: '2026-09-20',
  startMinute,
  durationMin: 60,
  title: null,
  notes: null,
  priority: 'none',
  isOverridden: false,
  groupId: null,
  authorId: null,
  assigneeId: null,
});

describe('suggestForGap', () => {
  const gym = makeActivity({ id: 'gym', defaultDurationMin: 90, sortOrder: 2 });
  const read = makeActivity({ id: 'read', defaultDurationMin: 30, sortOrder: 1 });
  const work = makeActivity({ id: 'work', defaultDurationMin: 60, sortOrder: 0 });

  it('puts what is usually done around this time first', () => {
    const history = [occurrence('gym', 1080), occurrence('gym', 1100), occurrence('read', 600)];
    const result = suggestForGap({ startMinute: 1050, endMinute: 1200 }, [work, read, gym], history);
    expect(result[0]).toMatchObject({ activityId: 'gym', timesAround: 2, durationMin: 90 });
  });

  it('never runs past the gap', () => {
    const result = suggestForGap({ startMinute: 600, endMinute: 645 }, [gym], []);
    expect(result[0]?.durationMin).toBe(45);
  });

  it('falls back to the activity order and skips tiny gaps', () => {
    expect(suggestForGap({ startMinute: 600, endMinute: 700 }, [gym, read, work], [])[0]?.activityId).toBe('work');
    expect(suggestForGap({ startMinute: 600, endMinute: 610 }, [work], [])).toEqual([]);
  });
});

describe('rollover', () => {
  it('lists only unmarked events that started that day', () => {
    const segments = [
      makeSegment({ ruleId: 'a', occurrenceDate: '2026-09-28' }),
      makeSegment({ ruleId: 'b', occurrenceDate: '2026-09-28' }),
      makeSegment({ ruleId: 'c', occurrenceDate: '2026-09-27', continuesFromPrevDay: true }),
    ];
    const marks = new Map([['a:2026-09-28', 'done' as const]]);
    expect(unfinishedOn(segments, marks).map((s) => s.ruleId)).toEqual(['b']);
  });

  it('gives each carried event the earliest free stretch after now that fits', () => {
    const items = [
      makeSegment({ startMinute: 540, endMinute: 600 }),
      makeSegment({ startMinute: 700, endMinute: 730 }),
    ];
    const target = [makeSegment({ startMinute: 600, endMinute: 660 })];
    const slots = planRollover(items, target, { notBefore: 560 });
    expect(slots.map((slot) => slot.startMinute)).toEqual([660, 560]);
  });

  it('keeps the original time when nothing fits', () => {
    const items = [makeSegment({ startMinute: 540, endMinute: 900 })];
    const target = [makeSegment({ startMinute: 480, endMinute: 1320 })];
    expect(planRollover(items, target)[0]?.startMinute).toBe(540);
  });
});

describe('planDigests', () => {
  const TZ = 'Europe/Prague';
  const base = {
    reviewMinute: null,
    activities: new Map([['activity-1', makeActivity({ id: 'activity-1', name: 'Work' })]]),
    marks: new Map(),
    quietHours: { enabled: false, fromMinute: 0, toMinute: 0 },
    timeZone: TZ,
  };

  it('briefs the day ahead and skips a moment already gone', () => {
    const days = new Map([
      ['2026-09-29', [makeSegment({ startMinute: 540, priority: 'high' })]],
      ['2026-09-30', []],
    ]);
    const result = planDigests({
      ...base,
      briefingMinute: 450,
      days,
      now: toInstant('2026-09-29', 420, TZ),
    });
    expect(result.map((n) => n.id)).toEqual(['digest:briefing:2026-09-29', 'digest:briefing:2026-09-30']);
    expect(result[0]?.body).toBe('1 plan today · first up: Work at 09:00 · 1 important.');

    const later = planDigests({ ...base, briefingMinute: 450, days, now: toInstant('2026-09-29', 500, TZ) });
    expect(later.map((n) => n.id)).toEqual(['digest:briefing:2026-09-30']);
  });

  it('counts progress in the evening review', () => {
    const days = new Map([
      ['2026-09-29', [makeSegment({ ruleId: 'a' }), makeSegment({ ruleId: 'b' })]],
    ]);
    const [review] = planDigests({
      ...base,
      briefingMinute: null,
      reviewMinute: 1260,
      days,
      marks: new Map([['a:2026-08-24', 'done' as const]]),
      now: toInstant('2026-09-29', 600, TZ),
    });
    expect(review?.categoryId).toBe('digest.review');
    expect(review?.body).toContain('of 2 done');
  });
});
