import { describe, expect, it } from 'vitest';
import { REMINDER_OFFSETS, formatOffset, visibleOffsets } from './reminderOffsets';

describe('formatOffset', () => {
  it('names the zero offset', () => {
    expect(formatOffset(0)).toBe('At time');
  });

  it('renders minutes compactly', () => {
    expect(formatOffset(-1)).toBe('1m');
    expect(formatOffset(-30)).toBe('30m');
  });

  it('renders whole hours as hours', () => {
    expect(formatOffset(-60)).toBe('1h');
    expect(formatOffset(-120)).toBe('2h');
  });

  it('renders days rather than 24h multiples', () => {
    expect(formatOffset(-1440)).toBe('1 day');
    expect(formatOffset(-2880)).toBe('2 days');
  });

  it('renders a week rather than 7 days', () => {
    expect(formatOffset(-10080)).toBe('1 week');
  });

  it('falls back to minutes for values off the ladder', () => {
    expect(formatOffset(-45)).toBe('45m');
    expect(formatOffset(-90)).toBe('90m');
  });
});

describe('the reminder ladder', () => {
  it('matches the order Calendar uses', () => {
    expect(REMINDER_OFFSETS.map(formatOffset)).toEqual([
      'At time',
      '1m',
      '2m',
      '5m',
      '10m',
      '15m',
      '30m',
      '1h',
      '2h',
      '1 day',
      '2 days',
      '1 week',
    ]);
  });

  it('lists only lead times, never times after the start', () => {
    expect(REMINDER_OFFSETS.every((offset) => offset <= 0)).toBe(true);
  });

  it('contains no duplicates', () => {
    expect(new Set(REMINDER_OFFSETS).size).toBe(REMINDER_OFFSETS.length);
  });
});

describe('visibleOffsets', () => {
  it('shows the whole ladder when nothing is chosen', () => {
    expect(visibleOffsets([])).toHaveLength(REMINDER_OFFSETS.length);
  });

  it('orders from the latest lead time to the earliest', () => {
    const shown = visibleOffsets([]);
    expect(shown[0]).toBe(0);
    expect(shown.at(-1)).toBe(-10080);
  });

  it('keeps a value already on the ladder from appearing twice', () => {
    expect(visibleOffsets([-15]).filter((offset) => offset === -15)).toHaveLength(1);
  });

  it('surfaces a value that is not on the ladder', () => {
    expect(visibleOffsets([-45])).toContain(-45);
  });
});
