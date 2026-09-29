import type { LocalDate } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { modifyOccurrence, updateRule } from '@/db';
import { RsvpSection } from '@/features/club';
import { LiveChecklist, NoteField } from '@/features/details';
import { SharedBadge } from '@/features/groups';
import { useCanEdit, useChecklist } from '@/hooks';
import { headerActions } from '@/navigation/headerActions';
import { t } from '@/i18n';
import { Column, FormGroup, FormRow, FormScreen, Icon, Section, Text } from '@/ui';
import { EventSummary } from './EventSummary';
import { OverlapSection } from './overlaps/OverlapSection';
import { useEventDetail } from './useEventDetail';

const DATE_LABEL = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

export function EventDetailScreen() {
  const router = useRouter();
  const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
  const detail = useEventDetail(id, date as LocalDate | undefined);
  const scope = detail?.scope ?? null;
  const checklist = useChecklist(id, scope);
  const canEdit = useCanEdit();
  const editable = detail ? canEdit(detail.rule) : true;

  const saveNote = useCallback(
    (notes: string) => {
      const trimmed = notes.trim() || null;
      if (scope) void modifyOccurrence(id, scope, { notes: trimmed });
      else void updateRule(id, { notes: trimmed });
    },
    [scope, id],
  );

  if (!detail) {
    return (
      <FormScreen>
        <Text variant="body" color="secondary">
          This event no longer exists.
        </Text>
      </FormScreen>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          // Without the right to change it there is nothing for the pen to open,
          // and offering it would only produce a rejected write.
          ...headerActions({
            right: editable
              ? [
                  {
                    label: 'Edit',
                    sf: 'pencil',
                    variant: 'prominent',
                    standalone: false,
                    // An empty string is not nullish, so a missing date must be
                    // omitted rather than passed through as ''.
                    onPress: () =>
                      router.push({
                        pathname: '/event/[id]/edit',
                        params: date ? { id, date } : { id },
                      }),
                  },
                ]
              : [],
          }),
        }}
      />

      <FormScreen>
        <Column gap="xl">
          <EventSummary
            title={detail.title}
            activity={detail.activity}
            range={detail.range}
            duration={detail.duration}
            repeat={detail.repeat}
            dateLabel={date ? DATE_LABEL.format(new Date(`${date}T00:00:00Z`)) : null}
            shared={
              <SharedBadge
                groupId={detail.rule.groupId}
                authorId={detail.rule.authorId}
                size="full"
              />
            }
          />

          {date ? <OverlapSection ruleId={id} date={date as LocalDate} /> : null}

          <RsvpSection ruleId={id} date={detail.date} groupId={detail.rule.groupId} />

          <FormGroup>
            <FormRow
              label={t('focus.action')}
              showChevron
              onPress={() =>
                router.push({
                  pathname: '/focus',
                  params: {
                    ruleId: id,
                    activityId: detail.activity?.id,
                    title: detail.title,
                  },
                })
              }
            >
              <Icon name="timer" size={15} effect="bounce" />
            </FormRow>
          </FormGroup>

          <Section
            title={scope ? 'Note for this day' : 'Note'}
            footer={editable ? undefined : t('event.readOnly')}
          >
            <NoteField
              value={detail.notes}
              onChange={saveNote}
              saveOnBlur
              editable={editable}
            />
          </Section>

          <LiveChecklist
            ruleId={id}
            scope={scope}
            date={detail.date}
            items={checklist}
            editable={editable}
          />
        </Column>
      </FormScreen>
    </>
  );
}
