import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useDayTimeline, useNow, useNowSnapshot, useSettings } from '@/hooks';
import { useTheme } from '@/theme';
import { Column } from '@/ui';
import { DayList } from './DayList';
import { NowCard } from './NowCard';
import { useSelectedDate } from './SelectedDateContext';
import { EventPreviewOverlay } from './EventPreviewOverlay';
import { useEventActions } from './useEventActions';
import { WeekStrip } from './WeekStrip';

export function TodayScreen() {
  const theme = useTheme();
  const router = useRouter();
  const settings = useSettings();
  const moment = useNow(settings.timeZone);
  const { date, today, isToday, setDate } = useSelectedDate();
  const runAction = useEventActions();

  const { items } = useDayTimeline(date);
  const snapshot = useNowSnapshot(moment);

  const openGap = useCallback(
    (startMinute: number) =>
      router.push({ pathname: '/event/new', params: { date, startMinute } }),
    [router, date],
  );

  const openSegment = useCallback(
    (ruleId: string, occurrenceDate: string) =>
      router.push({ pathname: '/event/[id]', params: { id: ruleId, date: occurrenceDate } }),
    [router],
  );

  const header = (
    <Column gap="lg" style={{ paddingBottom: theme.spacing.md }}>
      <WeekStrip date={date} today={today} onSelect={setDate} />
      {isToday ? <NowCard snapshot={snapshot} /> : null}
    </Column>
  );

  return (
    <>
      <EventPreviewOverlay onRunAction={runAction} />
      <DayList
        date={date}
        items={items}
        header={header}
        onSelectGap={openGap}
        onSelectSegment={openSegment}
      />
    </>
  );
}
