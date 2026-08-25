/**
 * Moves one entry to a new position, returning a new order. SwiftUI's `onMove`
 * reports a destination that already accounts for the row being lifted out, so
 * a downward move needs the index shifted back by one.
 */
export function moveByIndex(ids: readonly string[], from: number, to: number): string[] {
  if (from < 0 || from >= ids.length) return [...ids];

  const next = [...ids];
  const [moved] = next.splice(from, 1);
  const target = to > from ? to - 1 : to;
  next.splice(Math.max(0, Math.min(next.length, target)), 0, moved!);
  return next;
}
