import { dailyAverage, formatDuration, summariseByActivity } from '@scheduler/core';
import { useMemo, useState } from 'react';
import { useActivities, useOccurrences, useSettings } from '@/hooks';
import { todayIn } from '@scheduler/core';
import { useTheme } from '@/theme';
import { Column, FormGroup, FormRow, FormScreen, Section, Segmented, Text } from '@/ui';
import { ActivityBar } from './ActivityBar';
import { PERIODS, periodRange, type Period } from './period';

export function InsightsScreen() {
  const theme = useTheme();
  const settings = useSettings();
  const { byId } = useActivities();
  const [period, setPeriod] = useState<Period>('week');

  const range = useMemo(
    () => periodRange(period, todayIn(settings.timeZone)),
    [period, settings.timeZone],
  );

  const occurrences = useOccurrences(range.from, range.to);
  const summary = useMemo(() => summariseByActivity(occurrences), [occurrences]);
  const perDay = dailyAverage(summary.totalMinutes, range.days);

  return (
    <FormScreen>
      <Segmented options={PERIODS} value={period} onChange={setPeriod} />

      <Section title="Planned time">
        <FormGroup>
          <FormRow label="Total" detail={formatDuration(summary.totalMinutes)} />
          {range.days > 1 ? (
            <FormRow label="Average per day" detail={formatDuration(perDay)} />
          ) : null}
        </FormGroup>
      </Section>

      <Section
        title="By activity"
        footer={
          summary.totals.length === 0
            ? 'Nothing planned in this period yet.'
            : undefined
        }
      >
        <FormGroup>
          {summary.totals.length === 0 ? (
            <Column style={{ padding: theme.spacing.lg }}>
              <Text variant="body" color="tertiary">
                No activities yet
              </Text>
            </Column>
          ) : (
            summary.totals.map((total) => (
              <ActivityBar
                key={total.activityId}
                total={total}
                activity={byId.get(total.activityId)}
              />
            ))
          )}
        </FormGroup>
      </Section>
    </FormScreen>
  );
}
