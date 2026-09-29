import {
  addDays,
  expandRules,
  indexMarks,
  segmentsForDay,
  type DaySegment,
  type LocalDate,
} from '@scheduler/core';
import {
  activeMarksQuery,
  activeOverridesQuery,
  activeRulesQuery,
  toMark,
  toOverride,
  toRule,
} from '@/db';

/** The schedule for a run of days, read straight from the database. */
export async function loadDays(from: LocalDate, to: LocalDate) {
  const [rules, overrides, marks] = await Promise.all([
    activeRulesQuery,
    activeOverridesQuery,
    activeMarksQuery,
  ]);
  const occurrences = expandRules(rules.map(toRule), overrides.map(toOverride), { from, to });

  const days = new Map<LocalDate, DaySegment[]>();
  for (let date = from; date <= to; date = addDays(date, 1)) {
    days.set(date, segmentsForDay(occurrences, date));
  }
  return { days, marks: indexMarks(marks.map(toMark)) };
}
