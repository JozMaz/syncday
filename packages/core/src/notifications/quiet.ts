import type { QuietHours } from '../domain';
import { normalizeMinute, type Minutes } from '../time';

export function inQuietHours(minute: Minutes, quietHours: QuietHours): boolean {
  if (!quietHours.enabled) return false;
  const { fromMinute, toMinute } = quietHours;
  const m = normalizeMinute(minute);
  return fromMinute <= toMinute
    ? m >= fromMinute && m < toMinute
    : m >= fromMinute || m < toMinute;
}
