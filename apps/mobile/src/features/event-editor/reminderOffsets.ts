/** The ladder Apple Calendar offers, in the same order. */
export const REMINDER_OFFSETS: readonly number[] = [
  0, -1, -2, -5, -10, -15, -30, -60, -120, -1440, -2880, -10080,
];

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;
const MINUTES_PER_WEEK = 10080;

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`;

export function formatOffset(offsetMin: number): string {
  if (offsetMin === 0) return 'At time';

  const minutes = Math.abs(offsetMin);
  if (minutes % MINUTES_PER_WEEK === 0) return plural(minutes / MINUTES_PER_WEEK, 'week');
  if (minutes % MINUTES_PER_DAY === 0) return plural(minutes / MINUTES_PER_DAY, 'day');
  if (minutes % MINUTES_PER_HOUR === 0) return `${minutes / MINUTES_PER_HOUR}h`;
  return `${minutes}m`;
}

/** The ladder plus anything already chosen, latest lead time first. */
export function visibleOffsets(selected: readonly number[]): number[] {
  return [...new Set([...REMINDER_OFFSETS, ...selected])].sort((a, b) => b - a);
}
