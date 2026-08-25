import { MINUTES_PER_DAY, toInstant, type Moment } from '@scheduler/core';
import type { WidgetTimelineEntry } from 'expo-widgets';
import { loadDayContext, propsAtMoment, type DayContext } from './snapshot';
import type { CurrentActivityProps } from './types';
import { currentActivityWidget } from './widget';

const MAX_ENTRIES = 40;

/**
 * One entry per block boundary in the next 24 hours. WidgetKit then advances
 * the widget on its own, so it stays correct without the app ever running.
 */
function transitionMinutes(context: DayContext): number[] {
  const { moment } = context;
  const horizon = moment.minute + MINUTES_PER_DAY;
  const points = new Set<number>([moment.minute]);

  for (const segment of context.segments) {
    const dayOffset = segment.date === moment.date ? 0 : MINUTES_PER_DAY;
    for (const edge of [segment.startMinute + dayOffset, segment.endMinute + dayOffset]) {
      if (edge > moment.minute && edge <= horizon) points.add(edge);
    }
  }

  return [...points].sort((a, b) => a - b).slice(0, MAX_ENTRIES);
}

export function buildTimeline(
  context: DayContext,
): WidgetTimelineEntry<CurrentActivityProps>[] {
  return transitionMinutes(context).map((minute) => {
    const moment: Moment = { date: context.moment.date, minute };
    return {
      date: toInstant(context.moment.date, minute, context.timeZone),
      props: propsAtMoment(context, moment),
    };
  });
}

/** Best-effort: a widget that cannot refresh must never take the app down. */
export async function refreshWidgets(now: Date = new Date()): Promise<boolean> {
  try {
    const context = await loadDayContext(now);
    currentActivityWidget.updateTimeline(buildTimeline(context));
    return true;
  } catch (error) {
    console.warn('Widget refresh skipped', error);
    return false;
  }
}
