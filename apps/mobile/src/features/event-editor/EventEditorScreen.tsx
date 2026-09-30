import { weekdayOf, type LocalDate } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useActivities, useCanEdit, useGroups, useScheduleSource, useSettings } from '@/hooks';
import { t } from '@/i18n';
import { headerActions } from '@/navigation/headerActions';
import { DateField, FormBlock, FormGroup, FormRow, FormScreen, Section, TimeField } from '@/ui';
import { ActivityGrid } from './ActivityGrid';
import { AssigneeField } from './AssigneeField';
import { DetailsFields } from './DetailsFields';
import { DurationChips } from './DurationChips';
import { EditorPreview } from './EditorPreview';
import { PriorityField } from './PriorityField';
import { ReminderField } from './ReminderField';
import { SharedWithField } from './SharedWithField';
import { RepeatField } from './RepeatField';
import { useEventDetails } from './useEventDetails';
import { useEventForm, type EditScope } from './useEventForm';
import { useSlotConflicts } from './useSlotConflicts';
import { ConflictNote } from '@/features/today';
import { useSelectCreatedActivity } from './useSelectCreatedActivity';

type Params = { id?: string; date?: string; startMinute?: string; groupId?: string };

const DATE_LABEL = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

export function EventEditorScreen() {
  const router = useRouter();
  const settings = useSettings();
  const params = useLocalSearchParams<Params>();
  const { visible: activities } = useActivities();
  const { writable } = useGroups();
  const presetGroup = writable.some((summary) => summary.group.id === params.groupId)
    ? params.groupId
    : undefined;

  const form = useEventForm({
    ruleId: params.id,
    date: params.date,
    startMinute: params.startMinute ? Number(params.startMinute) : undefined,
    groupId: presetGroup,
    defaultActivityId: activities[0]?.id,
    defaultReminders: settings.defaultReminders,
    timeZone: settings.timeZone,
  });

  const { state, patch, setEnd, isEditing, isRecurring, endMinute, canSave } = form;
  const details = useEventDetails(params.id, params.date as LocalDate | undefined);
  const occurrenceDate = (params.date as LocalDate | undefined) ?? state.startDate;
  const clashes = useSlotConflicts(occurrenceDate, state.startMinute, state.durationMin, params.id);

  // A backstop: the entry points are already hidden for an event the viewer
  // cannot change, but a deep link could still land here.
  const { rules } = useScheduleSource();
  const canEdit = useCanEdit();
  const existing = params.id ? rules.find((rule) => rule.id === params.id) : undefined;
  const editable = existing ? canEdit(existing) : true;

  useSelectCreatedActivity(
    useCallback((activityId: string) => patch({ activityId }), [patch]),
  );
  const finish = () => router.back();

  const withScope = (
    action: (scope: EditScope) => Promise<unknown>,
    title: string,
    message: string,
  ) => {
    if (!isEditing || !isRecurring || !params.date) {
      void action('series').then(finish);
      return;
    }
    Alert.alert(title, message, [
      { text: 'This day only', onPress: () => void action('occurrence').then(finish) },
      { text: 'All events', onPress: () => void action('series').then(finish) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // The note and checklist carry their own scope, so they are written the same
  // way whichever answer the alert gets.
  const save = async (scope: EditScope) => {
    const ruleId = await form.save(scope);
    if (ruleId) await details.save(ruleId, state.freq, occurrenceDate);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: isEditing ? 'Edit event' : 'New event',
          ...headerActions({
            left: [{ label: 'Cancel', sf: 'xmark', onPress: finish }],
            right: [
              {
                label: 'Save',
                sf: 'checkmark',
                variant: 'prominent',
                standalone: false,
                disabled: !canSave || !editable,
                onPress: () =>
                  withScope(save, 'Save changes', 'Apply the time and activity changes to:'),
              },
            ],
          }),
        }}
      />

      <FormScreen>
        <EditorPreview state={state} />

        <SharedWithField
          value={state.groupId}
          onChange={(groupId) => patch({ groupId, assigneeId: null })}
        />

        <AssigneeField
          groupId={state.groupId}
          value={state.assigneeId}
          onChange={(assigneeId) => patch({ assigneeId })}
        />

        <Section title="Activity">
          <ActivityGrid
            value={state.activityId}
            groupId={state.groupId}
            onChange={(activityId) => patch({ activityId })}
          />
        </Section>

        <Section footer={t('editor.priorityFooter')}>
          <FormGroup>
            <PriorityField value={state.priority} onChange={(priority) => patch({ priority })} />
          </FormGroup>
        </Section>

        <Section title="When">
          <FormGroup>
            <TimeField
              label="Starts"
              value={state.startMinute}
              onChange={(startMinute) => patch({ startMinute })}
            />
            <TimeField label="Ends" value={endMinute} onChange={setEnd} />
            <FormBlock>
              <DurationChips
                value={state.durationMin}
                onChange={(durationMin) => patch({ durationMin })}
              />
            </FormBlock>
            <DateField
              label="Date"
              value={state.startDate}
              onChange={(startDate) => patch({ startDate })}
            />
          </FormGroup>
        </Section>

        <ConflictNote conflicts={clashes} />

        <Section title="Repeat">
          <RepeatField
            freq={state.freq}
            byWeekday={state.byWeekday}
            startWeekday={weekdayOf(state.startDate)}
            onChange={patch}
          />
        </Section>

        <Section
          title="Reminders"
          footer="Reminders fire relative to the start of the block."
        >
          <FormGroup>
            <ReminderField
              value={state.reminders}
              onChange={(reminders) => patch({ reminders })}
            />
          </FormGroup>
        </Section>

        <DetailsFields
          state={details.state}
          freq={state.freq}
          dateLabel={DATE_LABEL.format(new Date(`${occurrenceDate}T00:00:00Z`))}
          onChangeScope={details.setScope}
          onChangeLayer={details.patchLayer}
        />

        {isEditing && editable ? (
          <FormGroup>
            <FormRow
              label="Delete event"
              destructive
              onPress={() =>
                withScope(form.remove, 'Delete event', 'This event repeats.')
              }
            />
          </FormGroup>
        ) : null}
      </FormScreen>
    </>
  );
}
