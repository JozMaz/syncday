import type { Activity, DaySegment, Id, MarkIndex, QuietHours } from '../domain';
import { inQuietHours, type PlannedNotification } from '../notifications';
import { completionOf } from '../timeline';
import { addDays, formatMinutes, toInstant, todayIn, type LocalDate } from '../time';

export interface DigestInput {
  briefingMinute: number | null;
  reviewMinute: number | null;
  /** Segments for today and tomorrow, keyed by date. */
  days: ReadonlyMap<LocalDate, readonly DaySegment[]>;
  activities: ReadonlyMap<Id, Activity>;
  marks: MarkIndex;
  quietHours: QuietHours;
  now: Date;
  timeZone: string;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function briefingBody(segments: readonly DaySegment[], activities: ReadonlyMap<Id, Activity>) {
  const own = segments.filter((segment) => !segment.continuesFromPrevDay);
  if (own.length === 0) return 'Nothing planned yet. A good day to plan something good.';

  const first = own[0]!;
  const name = first.title ?? activities.get(first.activityId)?.name ?? 'your first plan';
  const important = own.filter((segment) => segment.priority === 'high').length;
  const parts = [
    `${plural(own.length, 'plan')} today`,
    `first up: ${name} at ${formatMinutes(first.startMinute)}`,
  ];
  if (important > 0) parts.push(`${important} important`);
  return `${parts.join(' · ')}.`;
}

function reviewBody(segments: readonly DaySegment[], marks: MarkIndex) {
  const { total, done, missed } = completionOf(segments, marks);
  if (total === 0) return 'How did today go? Take a minute to plan tomorrow.';
  const open = total - done - missed;
  if (open === 0) return `All ${plural(total, 'plan')} settled. Nicely done.`;
  return `${done} of ${total} done so far. Tick off the rest or carry them to tomorrow.`;
}

/**
 * A morning briefing and an evening review, today and tomorrow. They are
 * re-planned whenever the schedule changes, so the counts stay current.
 */
export function planDigests(input: DigestInput): PlannedNotification[] {
  const { now, timeZone, quietHours } = input;
  const today = todayIn(timeZone, now);
  const out: PlannedNotification[] = [];

  for (const date of [today, addDays(today, 1)]) {
    const segments = input.days.get(date) ?? [];
    const entries = [
      input.briefingMinute === null
        ? null
        : {
            id: `digest:briefing:${date}`,
            minute: input.briefingMinute,
            title: 'Good morning',
            body: briefingBody(segments, input.activities),
          },
      input.reviewMinute === null
        ? null
        : {
            id: `digest:review:${date}`,
            minute: input.reviewMinute,
            title: 'Evening review',
            body: reviewBody(segments, input.marks),
            categoryId: 'digest.review',
          },
    ];

    for (const entry of entries) {
      if (!entry || inQuietHours(entry.minute, quietHours)) continue;
      const fireAt = toInstant(date, entry.minute, timeZone);
      if (fireAt.getTime() <= now.getTime()) continue;
      out.push({
        id: entry.id,
        kind: 'digest',
        fireAt,
        title: entry.title,
        body: entry.body,
        categoryId: 'categoryId' in entry ? entry.categoryId : undefined,
        data: { date },
      });
    }
  }

  return out.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}
