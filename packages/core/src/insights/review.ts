import type { DaySegment, MarkIndex } from '../domain';
import { completionOf, type Completion } from '../timeline';
import { compareLocalDate, type LocalDate } from '../time';

export interface DayReview extends Completion {
  date: LocalDate;
}

export interface PeriodReview {
  days: DayReview[];
  /** Totals over the days already reached; the future is not counted against you. */
  total: Completion;
  /** Share of settled events that got done, 0–1; null before anything was settled. */
  rate: number | null;
  bestDay: DayReview | null;
  focusMinutes: number;
}

export interface ReviewInput {
  days: ReadonlyMap<LocalDate, readonly DaySegment[]>;
  marks: MarkIndex;
  focus: readonly { date: LocalDate; minutes: number }[];
  today: LocalDate;
}

export function reviewPeriod({ days, marks, focus, today }: ReviewInput): PeriodReview {
  const reviews: DayReview[] = [...days.entries()]
    .sort(([a], [b]) => compareLocalDate(a, b))
    .map(([date, segments]) => ({
      date,
      ...completionOf(
        segments.filter((segment) => !segment.continuesFromPrevDay),
        marks,
      ),
    }));

  const reached = reviews.filter((day) => compareLocalDate(day.date, today) <= 0);
  const total = reached.reduce<Completion>(
    (sum, day) => ({
      total: sum.total + day.total,
      done: sum.done + day.done,
      missed: sum.missed + day.missed,
    }),
    { total: 0, done: 0, missed: 0 },
  );

  const settled = total.done + total.missed;
  const best = reached.reduce<DayReview | null>(
    (top, day) => (day.done > 0 && (!top || day.done > top.done) ? day : top),
    null,
  );
  const dates = new Set(days.keys());

  return {
    days: reviews,
    total,
    rate: settled > 0 ? total.done / settled : null,
    bestDay: best,
    focusMinutes: focus
      .filter((session) => dates.has(session.date))
      .reduce((sum, session) => sum + session.minutes, 0),
  };
}
