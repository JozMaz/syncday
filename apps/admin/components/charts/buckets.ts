import type { DayPoint, RevenuePoint, StatRange } from '@/lib/api/types';

export interface ChartProps {
  points: ChartPoint[];
  format: (value: number) => string;
  label: string;
}

export interface ChartPoint {
  /** Under the axis: "27. 11." or "lis". */
  label: string;
  /** In the tooltip and the table: the whole day, week or month. */
  title: string;
  value: number;
}

/** Counts add up over a week; a running total takes its last day; daily actives average. */
export type Combine = 'sum' | 'last' | 'mean';

const DAY = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const LONG_DAY = new Intl.DateTimeFormat('cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const MONTH = new Intl.DateTimeFormat('cs-CZ', { month: 'short', timeZone: 'UTC' });
const LONG_MONTH = new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const date = (day: string) => new Date(`${day}T00:00:00Z`);

function weekOf(day: string): string {
  const d = date(day);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const combine = (values: number[], how: Combine) =>
  how === 'sum'
    ? values.reduce((a, b) => a + b, 0)
    : how === 'last'
      ? (values.at(-1) ?? 0)
      : Math.round((values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)) * 10) / 10;

/** Days for a week or a month, weeks for a quarter, months for a year. */
export function toPoints(series: DayPoint[], days: StatRange, pick: (day: DayPoint) => number, how: Combine): ChartPoint[] {
  if (days <= 30) {
    return series.map((d) => ({ label: DAY.format(date(d.day)), title: LONG_DAY.format(date(d.day)), value: pick(d) }));
  }

  const key = days <= 90 ? weekOf : (day: string) => day.slice(0, 7);
  const groups = new Map<string, DayPoint[]>();
  for (const d of series) groups.set(key(d.day), [...(groups.get(key(d.day)) ?? []), d]);

  return [...groups.values()].map((group) => {
    const first = date(group[0]!.day);
    const last = date(group.at(-1)!.day);
    const value = combine(group.map(pick), how);
    return days <= 90
      ? { label: DAY.format(first), title: `${DAY.format(first)} – ${DAY.format(last)}`, value }
      : { label: MONTH.format(first), title: LONG_MONTH.format(first), value };
  });
}

/** RevenueCat's own periods, already days, weeks or months to match the range. */
export function fromPeriods(periods: RevenuePoint[], days: StatRange): ChartPoint[] {
  return periods.map((period) => {
    const start = date(period.start);
    const [label, title] =
      days <= 30
        ? [DAY.format(start), LONG_DAY.format(start)]
        : days <= 90
          ? [DAY.format(start), `týden od ${DAY.format(start)}`]
          : [MONTH.format(start), LONG_MONTH.format(start)];
    return { label, title: period.incomplete ? `${title}, ještě běží` : title, value: period.value };
  });
}

export const sumOf = (series: DayPoint[], pick: (day: DayPoint) => number) =>
  series.reduce((sum, day) => sum + pick(day), 0);
