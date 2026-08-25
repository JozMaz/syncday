import { describe, expect, it } from 'vitest';
import { periodRange } from './period';

describe('periodRange', () => {
  it('covers a single day', () => {
    expect(periodRange('day', '2026-08-24')).toEqual({
      from: '2026-08-24',
      to: '2026-08-24',
      days: 1,
    });
  });

  it('covers Monday to Sunday for a week', () => {
    expect(periodRange('week', '2026-08-27')).toEqual({
      from: '2026-08-24',
      to: '2026-08-30',
      days: 7,
    });
  });

  it('covers a whole calendar month', () => {
    expect(periodRange('month', '2026-08-15')).toEqual({
      from: '2026-08-01',
      to: '2026-08-31',
      days: 31,
    });
  });

  it('handles a short month', () => {
    expect(periodRange('month', '2026-02-10')).toEqual({
      from: '2026-02-01',
      to: '2026-02-28',
      days: 28,
    });
  });

  it('handles a leap February', () => {
    expect(periodRange('month', '2028-02-10').to).toBe('2028-02-29');
  });

  it('rolls a December month into the next year', () => {
    expect(periodRange('month', '2026-12-05')).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
      days: 31,
    });
  });
});
