import type { Weekday } from './date';

export function bitOfWeekday(weekday: Weekday): number {
  return 1 << weekday;
}

export function weekdayMask(...weekdays: Weekday[]): number {
  return weekdays.reduce<number>((mask, day) => mask | bitOfWeekday(day), 0);
}

export function maskHasWeekday(mask: number, weekday: Weekday): boolean {
  return (mask & bitOfWeekday(weekday)) !== 0;
}

export function weekdaysInMask(mask: number): Weekday[] {
  const out: Weekday[] = [];
  for (let day = 0; day < 7; day += 1) {
    if (maskHasWeekday(mask, day as Weekday)) out.push(day as Weekday);
  }
  return out;
}

export const WEEKDAY_MASK_ALL = 0b1111111;
export const WEEKDAY_MASK_WEEKDAYS = weekdayMask(1, 2, 3, 4, 5);
export const WEEKDAY_MASK_WEEKEND = weekdayMask(0, 6);
