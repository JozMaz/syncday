import { completionOf, isDayComplete } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useDayTimeline, useMarks, useNow, useNowSnapshot, useSettings } from '@/hooks';
import { useTheme } from '@/theme';
import { t } from '@/i18n';
import { Column, Fab } from '@/ui';
import { useEntitlement } from '@/entitlements';
import { AnnouncementBanner } from '@/features/club';
import { HabitsStrip, SharedGoalsCard } from '@/features/habits';
import { RolloverBanner } from '@/features/planning';
import { usePaywall, usePendingPaywall } from '@/features/premium';
import { DayList } from './DayList';
import { NowCard } from './NowCard';
import { useScope } from './ScopeContext';
import { ScopeSwitcher } from './ScopeSwitcher';
import { useSelectedDate } from './SelectedDateContext';
import { EventPreviewOverlay } from './EventPreviewOverlay';
import { useEventActions } from './useEventActions';
import { useNewEvent } from './useNewEvent';
import { WeekStrip } from './WeekStrip';

export function TodayScreen() {
  const theme = useTheme();
  const router = useRouter();
  const settings = useSettings();
  const moment = useNow(settings.timeZone);
  const { date, today, isToday, setDate } = useSelectedDate();
  const runAction = useEventActions();
  const newEvent = useNewEvent();
  const { can } = useEntitlement();
  const openPaywall = usePaywall();
  usePendingPaywall();

  const { scope, target } = useScope();
  const { items, visible, conflicts } = useDayTimeline(date, scope);
  const snapshot = useNowSnapshot(moment, scope);
  const marks = useMarks();
  const dayComplete = isToday && isDayComplete(completionOf(visible, marks));

  const openGap = useCallback(
    (startMinute: number) =>
      router.push({
        pathname: '/event/new',
        params: { date, startMinute, ...(target ? { groupId: target } : {}) },
      }),
    [router, date, target],
  );

  // Only a gap still ahead can be filled; today's is trimmed to start from now.
  const fillGap = useCallback(
    (startMinute: number, endMinute: number) => {
      if (!can('smartPlanning')) return openPaywall('smartPlanning');
      const start = isToday ? Math.max(startMinute, Math.ceil(moment.minute / 5) * 5) : startMinute;
      router.push({
        pathname: '/plan/fill',
        params: {
          date,
          start: String(start),
          end: String(endMinute),
          ...(target ? { groupId: target } : {}),
        },
      });
    },
    [can, openPaywall, isToday, moment.minute, router, date, target],
  );

  const openSegment = useCallback(
    (ruleId: string, occurrenceDate: string) =>
      router.push({ pathname: '/event/[id]', params: { id: ruleId, date: occurrenceDate } }),
    [router],
  );

  const header = (
    <Column gap="lg" style={{ paddingBottom: theme.spacing.md }}>
      <ScopeSwitcher />
      <WeekStrip date={date} today={today} onSelect={setDate} />
      {isToday ? <AnnouncementBanner /> : null}
      {isToday ? <RolloverBanner today={today} timeZone={settings.timeZone} /> : null}
      {isToday ? <NowCard snapshot={snapshot} dayComplete={dayComplete} /> : null}
      {isToday ? <HabitsStrip today={today} timeZone={settings.timeZone} /> : null}
      {isToday ? <SharedGoalsCard today={today} /> : null}
    </Column>
  );

  return (
    <>
      <EventPreviewOverlay onRunAction={runAction} />
      <DayList
        date={date}
        today={today}
        nowMinute={moment.minute}
        items={items}
        conflicts={conflicts}
        hideGroup={scope !== 'all' && scope !== 'personal'}
        header={header}
        onSelectGap={openGap}
        onFillGap={date >= today ? fillGap : undefined}
        onSelectSegment={openSegment}
      />
      <Fab sf="plus" label={t('today.newEvent')} onPress={newEvent} />
    </>
  );
}
