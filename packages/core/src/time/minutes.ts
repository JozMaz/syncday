export type Minutes = number;
export type DurationMinutes = number;

export const MINUTES_PER_DAY = 1440;

export function normalizeMinute(minutes: Minutes): Minutes {
  return ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function formatMinutes(minutes: Minutes): string {
  const normalized = normalizeMinute(minutes);
  const h = String(Math.floor(normalized / 60)).padStart(2, '0');
  const m = String(normalized % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function parseMinutes(value: string): Minutes {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) throw new RangeError(`Invalid time: ${JSON.stringify(value)}`);
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (hours > 23 || mins > 59) throw new RangeError(`Invalid time: ${JSON.stringify(value)}`);
  return hours * 60 + mins;
}

export function formatDuration(minutes: DurationMinutes): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatRange(start: Minutes, end: Minutes): string {
  return `${formatMinutes(start)} – ${formatMinutes(end)}`;
}

export function roundToStep(minutes: Minutes, step: number): Minutes {
  return Math.round(minutes / step) * step;
}
