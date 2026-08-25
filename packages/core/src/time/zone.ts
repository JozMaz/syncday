import { addDays, formatLocalDate, parseLocalDate, type LocalDate } from './date';
import { MINUTES_PER_DAY, normalizeMinute, type Minutes } from './minutes';

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function partsAt(instant: number, timeZone: string): ZonedParts {
  const out = {} as Record<string, number>;
  for (const part of formatterFor(timeZone).formatToParts(new Date(instant))) {
    if (part.type !== 'literal') out[part.type] = Number(part.value);
  }
  return out as unknown as ZonedParts;
}

function offsetAt(instant: number, timeZone: string): number {
  const p = partsAt(instant, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(instant / 1000) * 1000;
}

function minuteOfDayAt(instant: number, timeZone: string): Minutes {
  const p = partsAt(instant, timeZone);
  return p.hour * 60 + p.minute;
}

function stampAt(instant: number, timeZone: string): number {
  const p = partsAt(instant, timeZone);
  return ((p.year * 100 + p.month) * 100 + p.day) * 10000 + p.hour * 100 + p.minute;
}

function stampOf(year: number, month: number, day: number, minuteOfDay: number): number {
  const hour = Math.floor(minuteOfDay / 60);
  return ((year * 100 + month) * 100 + day) * 10000 + hour * 100 + (minuteOfDay % 60);
}

/** First instant at or after a wall-clock time that a DST gap skipped over. */
function resolveForward(lo: number, hi: number, target: number, timeZone: string): number {
  let low = Math.min(lo, hi);
  let high = Math.max(lo, hi);
  while (high - low > 60_000) {
    const mid = low + Math.floor((high - low) / 2);
    if (stampAt(mid, timeZone) >= target) high = mid;
    else low = mid;
  }
  return high - (high % 60_000);
}

/**
 * The one bridge from wall-clock to absolute time, used only when handing a
 * moment to the OS notification scheduler.
 *
 * Ambiguous times (the hour repeated on a fall-back day) resolve to the earlier
 * instant; times erased by a spring-forward gap resolve to the moment the clock
 * jumps past them.
 */
export function toInstant(date: LocalDate, minute: Minutes, timeZone: string): Date {
  const dayShift = Math.floor(minute / MINUTES_PER_DAY);
  const { year, month, day } = parseLocalDate(addDays(date, dayShift));
  const minuteOfDay = normalizeMinute(minute);
  const target = stampOf(year, month, day, minuteOfDay);
  const guess = Date.UTC(year, month - 1, day, Math.floor(minuteOfDay / 60), minuteOfDay % 60);

  const first = guess - offsetAt(guess, timeZone);
  const second = guess - offsetAt(first, timeZone);
  const matches = [first, second].filter((candidate) => stampAt(candidate, timeZone) === target);

  if (matches.length > 0) return new Date(Math.min(...matches));
  return new Date(resolveForward(first, second, target, timeZone));
}

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function todayIn(timeZone: string, now: Date = new Date()): LocalDate {
  const { year, month, day } = partsAt(now.getTime(), timeZone);
  return formatLocalDate({ year, month, day });
}

export function minuteOfDayIn(timeZone: string, now: Date = new Date()): Minutes {
  return minuteOfDayAt(now.getTime(), timeZone);
}
