import { beforeEach, describe, expect, it } from 'vitest';
import { makeSegment, resetIds } from '../testing/factories';
import { busyFor, commonFreeSlots } from './availability';

beforeEach(resetIds);

describe('busyFor', () => {
  it('counts group events for everyone or for them, and their shared private time', () => {
    const group = [
      makeSegment({ startMinute: 540, endMinute: 600, title: 'Standup' }),
      makeSegment({ startMinute: 600, endMinute: 660, assigneeId: 'anna' }),
      makeSegment({ startMinute: 700, endMinute: 760, assigneeId: 'petr' }),
    ];
    const own = [makeSegment({ startMinute: 800, endMinute: 860, title: 'Dentist' })];
    const busy = busyFor('anna', group, own);
    expect(busy.map((b) => b.startMinute)).toEqual([540, 600, 800]);
    expect(busy[2]?.title).toBeNull();
  });
});

describe('commonFreeSlots', () => {
  it('finds time when everyone is free within working hours', () => {
    const anna = [{ startMinute: 540, endMinute: 600 }];
    const petr = [{ startMinute: 570, endMinute: 660 }, { startMinute: 720, endMinute: 780 }];
    const slots = commonFreeSlots([anna, petr], { minMinutes: 30, dayStart: 480, dayEnd: 840 });
    expect(slots).toEqual([
      { startMinute: 480, endMinute: 540 },
      { startMinute: 660, endMinute: 720 },
      { startMinute: 780, endMinute: 840 },
    ]);
  });

  it('skips stretches that are too short or already past', () => {
    const slots = commonFreeSlots([[{ startMinute: 500, endMinute: 900 }]], {
      minMinutes: 60,
      dayStart: 480,
      dayEnd: 960,
      notBefore: 490,
    });
    expect(slots).toEqual([{ startMinute: 900, endMinute: 960 }]);
  });
});
