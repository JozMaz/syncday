import { addDays, weekdayOf, type LocalDate } from '@scheduler/core';
import type { SampleEvent } from './sampleWeek';

/** A stable coin flip per key, so reseeding draws the same history. */
export function chance(key: string, rate: number): boolean {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (hash % 1000) / 1000 < rate;
}

export function daysBetween(from: LocalDate, to: LocalDate): LocalDate[] {
  const days: LocalDate[] = [];
  for (let day = from; day < to; day = addDays(day, 1)) days.push(day);
  return days;
}

export function occursOn(event: SampleEvent, day: LocalDate, monday: LocalDate): boolean {
  if (event.freq === 'daily') return true;
  if (event.freq === 'weekly') return event.weekdays?.includes(weekdayOf(day)) ?? false;
  return day === addDays(monday, event.dayOffset ?? 0);
}

export function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
