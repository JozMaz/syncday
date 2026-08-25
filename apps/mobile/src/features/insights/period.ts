import { addDays, diffDays, startOfIsoWeek, type LocalDate } from '@scheduler/core';

export type Period = 'day' | 'week' | 'month';

export const PERIODS: readonly { value: Period; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export interface PeriodRange {
  from: LocalDate;
  to: LocalDate;
  days: number;
}

/** The range a period covers, anchored on `date`. */
export function periodRange(period: Period, date: LocalDate): PeriodRange {
  if (period === 'day') return { from: date, to: date, days: 1 };

  if (period === 'week') {
    const from = startOfIsoWeek(date);
    const to = addDays(from, 6);
    return { from, to, days: 7 };
  }

  const from = `${date.slice(0, 7)}-01` as LocalDate;
  const to = addDays(addMonth(from), -1);
  return { from, to, days: diffDays(from, to) + 1 };
}

function addMonth(date: LocalDate): LocalDate {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
  return `${next}-01` as LocalDate;
}
