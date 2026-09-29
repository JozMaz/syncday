import {
  MINUTES_PER_DAY,
  todayIn,
  weekdayOf,
  type Frequency,
  type LocalDate,
  type Priority,
  type ScheduleRule,
} from '@scheduler/core';
import { useCallback, useEffect, useState } from 'react';
import {
  cancelOccurrence,
  createRule,
  ensureActivityInGroup,
  deleteRule,
  getRule,
  listRemindersForRule,
  modifyOccurrence,
  replaceRemindersForRule,
  updateRule,
  type ReminderSpec,
} from '@/db';

export type EditScope = 'occurrence' | 'series';

export interface EventFormState {
  activityId: string;
  title: string;
  startMinute: number;
  durationMin: number;
  freq: Frequency;
  interval: number;
  byWeekday: number | null;
  startDate: LocalDate;
  untilDate: LocalDate | null;
  priority: Priority;
  /** Null keeps the event personal; a group id shares it with that group. */
  groupId: string | null;
  /** One member of the group the event is for; null means everyone in it. */
  assigneeId: string | null;
  reminders: ReminderSpec[];
}

interface Options {
  ruleId?: string;
  date?: LocalDate;
  startMinute?: number;
  durationMin?: number;
  groupId?: string | null;
  defaultActivityId?: string;
  defaultReminders: ReminderSpec[];
  timeZone: string;
}

function initialState(options: Options): EventFormState {
  const startDate = options.date ?? todayIn(options.timeZone);
  return {
    activityId: options.defaultActivityId ?? '',
    title: '',
    startMinute: options.startMinute ?? 540,
    durationMin: options.durationMin ?? 60,
    freq: 'none',
    interval: 1,
    byWeekday: null,
    startDate,
    untilDate: null,
    priority: 'none',
    groupId: options.groupId ?? null,
    assigneeId: null,
    reminders: options.defaultReminders,
  };
}

function fromRule(rule: ScheduleRule, reminders: ReminderSpec[]): EventFormState {
  return {
    activityId: rule.activityId,
    title: rule.title ?? '',
    startMinute: rule.startMinute,
    durationMin: rule.durationMin,
    freq: rule.freq,
    interval: rule.interval,
    byWeekday: rule.byWeekday,
    startDate: rule.startDate,
    untilDate: rule.untilDate,
    priority: rule.priority,
    groupId: rule.groupId,
    assigneeId: rule.assigneeId,
    reminders,
  };
}

export function useEventForm(options: Options) {
  const [state, setState] = useState<EventFormState>(() => initialState(options));
  const [loaded, setLoaded] = useState(!options.ruleId);
  const isEditing = Boolean(options.ruleId);

  useEffect(() => {
    const { ruleId } = options;
    if (!ruleId) return;

    void (async () => {
      const [rule, reminders] = await Promise.all([
        getRule(ruleId),
        listRemindersForRule(ruleId),
      ]);
      if (rule) setState(fromRule(rule, reminders));
      setLoaded(true);
    })();
  }, [options.ruleId]);

  // Groups arrive from a live query too; a new event opened from a group's view
  // takes that group as soon as it is known.
  useEffect(() => {
    const preset = options.groupId;
    if (!preset || options.ruleId) return;
    setState((current) => (current.groupId ? current : { ...current, groupId: preset }));
  }, [options.groupId, options.ruleId]);

  // Activities arrive from a live query, so the first one lands after the
  // initial state and needs to fill an empty selection.
  useEffect(() => {
    const fallback = options.defaultActivityId;
    if (!fallback || options.ruleId) return;
    setState((current) => (current.activityId ? current : { ...current, activityId: fallback }));
  }, [options.defaultActivityId, options.ruleId]);

  const patch = useCallback(
    (changes: Partial<EventFormState>) => setState((current) => ({ ...current, ...changes })),
    [],
  );

  const setFreq = useCallback(
    (freq: Frequency) =>
      setState((current) => ({
        ...current,
        freq,
        byWeekday:
          freq === 'weekly' && current.byWeekday === null
            ? 1 << weekdayOf(current.startDate)
            : current.byWeekday,
      })),
    [],
  );

  const setEnd = useCallback(
    (endMinute: number) =>
      setState((current) => {
        const span = endMinute - current.startMinute;
        return { ...current, durationMin: span > 0 ? span : span + MINUTES_PER_DAY };
      }),
    [],
  );

  const save = useCallback(
    async (scope: EditScope) => {
      const { ruleId, date } = options;
      // A group event has to point at an activity everyone in the group can see,
      // or their cards would have no name, icon or colour to draw.
      const activityId = await ensureActivityInGroup(state.activityId, state.groupId);
      const draft = {
        activityId,
        title: state.title.trim() || null,
        startMinute: state.startMinute,
        durationMin: state.durationMin,
        freq: state.freq,
        interval: state.interval,
        byWeekday: state.freq === 'weekly' ? state.byWeekday : null,
        byMonthDay: null,
        startDate: state.startDate,
        untilDate: state.untilDate,
        priority: state.priority,
        groupId: state.groupId,
        assigneeId: state.groupId ? state.assigneeId : null,
      };

      if (!ruleId) {
        const row = await createRule({ ...draft, notes: null, detailScope: 'series' });
        if (!row) return null;
        await replaceRemindersForRule(row.id, state.reminders);
        return row.id;
      }

      if (scope === 'occurrence' && date) {
        await modifyOccurrence(ruleId, date, {
          startMinute: state.startMinute,
          durationMin: state.durationMin,
          activityId,
          title: draft.title,
          priority: state.priority,
        });
        return ruleId;
      }

      await updateRule(ruleId, draft);
      await replaceRemindersForRule(ruleId, state.reminders);
      return ruleId;
    },
    [options, state],
  );

  const remove = useCallback(
    async (scope: EditScope) => {
      const { ruleId, date } = options;
      if (!ruleId) return;
      if (scope === 'occurrence' && date) await cancelOccurrence(ruleId, date);
      else await deleteRule(ruleId);
    },
    [options],
  );

  const endMinute = (state.startMinute + state.durationMin) % MINUTES_PER_DAY;
  const isRecurring = state.freq !== 'none';
  const canSave = state.activityId !== '' && state.durationMin > 0;

  return { state, patch, setFreq, setEnd, save, remove, loaded, isEditing, isRecurring, endMinute, canSave };
}
