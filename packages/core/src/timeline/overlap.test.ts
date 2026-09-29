import { describe, expect, it } from 'vitest';
import { overlapWindow, spanOf } from './overlap';

const span = (startMinute: number, endMinute: number) => ({ startMinute, endMinute });

describe('overlapWindow', () => {
  it('returns the shared stretch of two blocks', () => {
    expect(overlapWindow(span(780, 960), span(810, 855))).toEqual({
      startMinute: 810,
      endMinute: 855,
      minutes: 45,
    });
  });

  it('is symmetric and handles a partial overlap', () => {
    expect(overlapWindow(span(600, 720), span(660, 780))).toEqual(overlapWindow(span(660, 780), span(600, 720)));
    expect(overlapWindow(span(600, 720), span(660, 780))?.minutes).toBe(60);
  });

  it('is null when blocks only touch or miss', () => {
    expect(overlapWindow(span(600, 660), span(660, 720))).toBeNull();
    expect(overlapWindow(span(600, 660), span(700, 720))).toBeNull();
  });
});

describe('spanOf', () => {
  it('covers every block', () => {
    expect(spanOf([span(780, 960), span(540, 600), span(900, 1000)])).toEqual(span(540, 1000));
  });

  it('is null for nothing', () => {
    expect(spanOf([])).toBeNull();
  });
});
