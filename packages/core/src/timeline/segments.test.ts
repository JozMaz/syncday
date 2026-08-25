import { beforeEach, describe, expect, it } from 'vitest';
import { expandDay } from '../recurrence';
import { makeRule, makeSegments, resetIds } from '../testing/factories';
import { buildDayTimeline } from './day';
import { findGaps } from './gaps';
import { assignLanes } from './lanes';
import { segmentsForDay } from './segments';

beforeEach(resetIds);

const sleep = makeRule({
  id: 'rule-sleep',
  freq: 'daily',
  startMinute: 1320,
  durationMin: 600,
  startDate: '2026-08-01',
});

function sleepSegments(date: string) {
  return segmentsForDay(expandDay([sleep], [], date), date);
}

describe('segmentsForDay', () => {
  it('splits a night-spanning block into a tail and a head', () => {
    const segments = sleepSegments('2026-08-25');
    expect(segments).toHaveLength(2);

    const [head, tail] = segments;
    expect(head).toMatchObject({
      startMinute: 0,
      endMinute: 480,
      continuesFromPrevDay: true,
      continuesToNextDay: false,
    });
    expect(tail).toMatchObject({
      startMinute: 1320,
      endMinute: 1440,
      continuesFromPrevDay: false,
      continuesToNextDay: true,
    });
  });

  it('remembers which day the block actually started on', () => {
    const [head, tail] = sleepSegments('2026-08-25');
    expect(head).toMatchObject({ date: '2026-08-25', occurrenceDate: '2026-08-24' });
    expect(tail).toMatchObject({ date: '2026-08-25', occurrenceDate: '2026-08-25' });
  });

  it('gives the two halves distinct keys but a shared occurrence key', () => {
    const [head, tail] = sleepSegments('2026-08-25');
    expect(head!.key).not.toBe(tail!.key);
    expect(head!.occurrenceKey).not.toBe(tail!.occurrenceKey);
    expect(head!.date).toBe(tail!.date);
  });

  it('drops zero-length blocks', () => {
    const empty = makeRule({ durationMin: 0, startDate: '2026-08-24' });
    expect(segmentsForDay(expandDay([empty], [], '2026-08-24'), '2026-08-24')).toEqual([]);
  });

  it('sorts by start time', () => {
    const later = makeRule({ startMinute: 900, startDate: '2026-08-24' });
    const earlier = makeRule({ startMinute: 480, startDate: '2026-08-24' });
    const segments = segmentsForDay(expandDay([later, earlier], [], '2026-08-24'), '2026-08-24');
    expect(segments.map((s) => s.startMinute)).toEqual([480, 900]);
  });
});

describe('findGaps', () => {
  it('reports free time between blocks', () => {
    const gaps = findGaps(makeSegments([[480, 540], [660, 720]]));
    expect(gaps).toEqual([{ startMinute: 540, endMinute: 660 }]);
  });

  it('omits edges by default so an empty morning is not shown as free time', () => {
    expect(findGaps(makeSegments([[540, 600]]))).toEqual([]);
    expect(findGaps(makeSegments([[540, 600]]), { includeEdges: true })).toEqual([
      { startMinute: 0, endMinute: 540 },
      { startMinute: 600, endMinute: 1440 },
    ]);
  });

  it('ignores slivers below the threshold', () => {
    expect(findGaps(makeSegments([[480, 540], [545, 600]]))).toEqual([]);
    expect(findGaps(makeSegments([[480, 540], [545, 600]]), { minMinutes: 5 })).toHaveLength(1);
  });

  it('treats overlapping blocks as one covered stretch', () => {
    const gaps = findGaps(makeSegments([[480, 720], [540, 600], [780, 840]]));
    expect(gaps).toEqual([{ startMinute: 720, endMinute: 780 }]);
  });
});

describe('assignLanes', () => {
  it('keeps sequential blocks in a single lane', () => {
    const laid = assignLanes(makeSegments([[480, 540], [540, 600]]));
    expect(laid.map((l) => l.lane)).toEqual([0, 0]);
    expect(laid.map((l) => l.laneCount)).toEqual([1, 1]);
  });

  it('splits overlapping blocks into side-by-side lanes', () => {
    const laid = assignLanes(makeSegments([[480, 720], [540, 600]]));
    expect(laid.map((l) => l.lane)).toEqual([0, 1]);
    expect(laid.every((l) => l.laneCount === 2)).toBe(true);
  });

  it('scopes lane counts to each cluster', () => {
    const laid = assignLanes(makeSegments([[480, 720], [540, 600], [900, 960]]));
    expect(laid.map((l) => l.laneCount)).toEqual([2, 2, 1]);
  });
});

describe('buildDayTimeline', () => {
  it('interleaves blocks and gaps in chronological order', () => {
    const morning = makeRule({ startMinute: 480, durationMin: 60, startDate: '2026-08-24' });
    const evening = makeRule({ startMinute: 660, durationMin: 60, startDate: '2026-08-24' });
    const segments = segmentsForDay(
      expandDay([morning, evening], [], '2026-08-24'),
      '2026-08-24',
    );

    expect(buildDayTimeline(segments).map((item) => item.type)).toEqual([
      'segment',
      'gap',
      'segment',
    ]);
  });
});
