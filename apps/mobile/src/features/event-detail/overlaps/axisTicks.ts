import type { Span } from '@scheduler/core';

const STEPS = [60, 120, 180, 240, 360];
const MAX_TICKS = 6;

/**
 * Marks from the whole hour the span starts in, spaced so no more than a
 * handful fit; counting from the start keeps both ends of a day labelled.
 */
export function axisTicks({ startMinute, endMinute }: Span): number[] {
  const step = STEPS.find((candidate) => (endMinute - startMinute) / candidate <= MAX_TICKS) ?? 720;
  const ticks: number[] = [];
  const first = Math.ceil(startMinute / 60) * 60;
  for (let minute = first; minute <= endMinute; minute += step) {
    ticks.push(minute);
  }
  return ticks;
}
