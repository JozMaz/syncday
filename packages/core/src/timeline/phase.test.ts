import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../domain';
import { phaseOf } from './phase';

const occurrence = (date: string, startMinute: number, durationMin: number) =>
  ({ date, startMinute, durationMin }) as Occurrence;

describe('phaseOf', () => {
  const now = { date: '2026-09-10', minute: 600 };

  it('counts down to a later start, across days too', () => {
    expect(phaseOf(occurrence('2026-09-10', 660, 30), now)).toEqual({ phase: 'upcoming', minutesUntil: 60 });
    expect(phaseOf(occurrence('2026-09-11', 600, 30), now)).toEqual({ phase: 'upcoming', minutesUntil: 1440 });
  });

  it('reports progress while running, including past midnight', () => {
    expect(phaseOf(occurrence('2026-09-10', 570, 60), now)).toEqual({
      phase: 'running',
      minutesLeft: 30,
      progress: 0.5,
    });
    expect(phaseOf(occurrence('2026-09-09', 1380, 720), now).phase).toBe('running');
  });

  it('says how long ago it ended', () => {
    expect(phaseOf(occurrence('2026-09-10', 480, 60), now)).toEqual({ phase: 'ended', minutesAgo: 60 });
  });
});
