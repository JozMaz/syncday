import type { DaySegment, Id } from '../domain';
import type { Span } from './gaps';

export function segmentsOverlap(a: Span, b: Span): boolean {
  return a.startMinute < b.endMinute && b.startMinute < a.endMinute;
}

/**
 * Which events each one actually collides with. Only direct overlaps count: an
 * event touching one that touches a third is not in conflict with the third.
 * Only segments with at least one conflict appear in the map.
 */
export function conflictsFor(segments: readonly DaySegment[]): Map<string, DaySegment[]> {
  const sorted = [...segments].sort((a, b) => a.startMinute - b.startMinute);
  const out = new Map<string, DaySegment[]>();
  const add = (segment: DaySegment, other: DaySegment) => {
    const list = out.get(segment.key) ?? [];
    list.push(other);
    out.set(segment.key, list);
  };

  let active: DaySegment[] = [];
  for (const segment of sorted) {
    active = active.filter((open) => open.endMinute > segment.startMinute);
    for (const open of active) {
      if (!segmentsOverlap(open, segment)) continue;
      add(open, segment);
      add(segment, open);
    }
    active.push(segment);
  }

  for (const list of out.values()) list.sort((a, b) => a.startMinute - b.startMinute);
  return out;
}

export interface Slot extends Span {
  /** The event being edited, which must not conflict with itself. */
  ruleId?: Id;
}

export function conflictsWithSlot(slot: Slot, segments: readonly DaySegment[]): DaySegment[] {
  return segments
    .filter((segment) => segment.ruleId !== slot.ruleId && segmentsOverlap(slot, segment))
    .sort((a, b) => a.startMinute - b.startMinute);
}
