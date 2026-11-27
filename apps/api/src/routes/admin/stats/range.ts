export const STAT_RANGES = [7, 30, 90, 365] as const;
export type StatRange = (typeof STAT_RANGES)[number];

const DAY_MS = 86_400_000;
const iso = (date: Date) => date.toISOString().slice(0, 10);

export interface Range {
  days: StatRange;
  /** UTC days, oldest first, today last. */
  dayList: string[];
  start: Date;
  previousStart: Date;
}

export function parseRange(value: string | undefined): StatRange | null {
  if (value === undefined) return 30;
  const days = Number(value);
  return STAT_RANGES.find((range) => range === days) ?? null;
}

/**
 * Whole buckets for the longer views, so the first bar is never a stub: a
 * quarter is the last 13 weeks from a Monday, a year the last 12 months from
 * the first of a month, each ending today.
 */
function startOf(days: StatRange, today: Date): Date {
  if (days === 365) return new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1));
  if (days === 90) {
    const monday = today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS;
    return new Date(monday - 12 * 7 * DAY_MS);
  }
  return new Date(today.getTime() - (days - 1) * DAY_MS);
}

export function rangeOf(days: StatRange, now = new Date()): Range {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = startOf(days, today);
  const length = Math.round((today.getTime() - start.getTime()) / DAY_MS) + 1;
  return {
    days,
    dayList: Array.from({ length }, (_, index) => iso(new Date(start.getTime() + index * DAY_MS))),
    start,
    previousStart: new Date(start.getTime() - length * DAY_MS),
  };
}
