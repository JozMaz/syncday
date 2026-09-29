import { addDays, diffDays, startOfIsoWeek, type LocalDate } from '@scheduler/core';

/** Ten years of weeks either side of the anchor: further than anyone swipes. */
export const WEEKS_EACH_WAY = 520;
export const WEEK_COUNT = WEEKS_EACH_WAY * 2 + 1;

/** The page a date's week sits on, counted from the anchor week in the middle. */
export function weekIndexOf(anchor: LocalDate, date: LocalDate): number {
  const weeks = Math.round(diffDays(startOfIsoWeek(anchor), startOfIsoWeek(date)) / 7);
  return WEEKS_EACH_WAY + weeks;
}

export function mondayAt(anchor: LocalDate, index: number): LocalDate {
  return addDays(startOfIsoWeek(anchor), (index - WEEKS_EACH_WAY) * 7);
}
