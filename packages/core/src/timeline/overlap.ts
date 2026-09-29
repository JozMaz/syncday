import type { Minutes } from '../time';
import type { Span } from './gaps';

export interface OverlapWindow extends Span {
  minutes: Minutes;
}

/** The stretch two blocks share, or null when they only touch or miss. */
export function overlapWindow(a: Span, b: Span): OverlapWindow | null {
  const startMinute = Math.max(a.startMinute, b.startMinute);
  const endMinute = Math.min(a.endMinute, b.endMinute);
  if (endMinute <= startMinute) return null;
  return { startMinute, endMinute, minutes: endMinute - startMinute };
}

/** The smallest span covering every block, for drawing them on one axis. */
export function spanOf(spans: readonly Span[]): Span | null {
  if (spans.length === 0) return null;
  return {
    startMinute: Math.min(...spans.map((span) => span.startMinute)),
    endMinute: Math.max(...spans.map((span) => span.endMinute)),
  };
}
