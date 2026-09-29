import { formatDuration, formatRange, markOf, type NowSnapshot } from '@scheduler/core';
import { clearMark, markOccurrence } from '@/db';
import { useActivities, useMarks, useSettings } from '@/hooks';
import { useTheme } from '@/theme';
import { t } from '@/i18n';
import { Column, GlassSurface, Icon, ProgressBar, Row, Text } from '@/ui';
import { DoneButton } from './DoneButton';
import { NextUp } from './NextUp';
import { NowActions } from './NowActions';
import { NowIdle } from './NowIdle';

interface Props {
  snapshot: NowSnapshot;
  dayComplete: boolean;
}

export function NowCard({ snapshot, dayComplete }: Props) {
  const theme = useTheme();
  const { byId } = useActivities();
  const marks = useMarks();
  const { timeZone } = useSettings();
  const { current } = snapshot;

  if (!current) {
    return (
      <GlassSurface padded radius="xl">
        <NowIdle snapshot={snapshot} dayComplete={dayComplete} />
      </GlassSurface>
    );
  }

  const activity = byId.get(current.activityId);
  const ramp = theme.ramp(activity?.color ?? 'graphite');
  const done = markOf(marks, current.ruleId, current.occurrenceDate) === 'done';
  const toggle = () =>
    void (done
      ? clearMark(current.ruleId, current.occurrenceDate)
      : markOccurrence(current.ruleId, current.occurrenceDate, 'done'));

  return (
    <GlassSurface padded radius="xl">
      <Column gap="md">
        <Row gap="sm" align="center">
          <Icon name="circle.fill" size={9} tint={ramp.base} effect={done ? undefined : 'pulse'} />
          <Text variant="caption" color="tertiary">
            {t('today.now')}
          </Text>
        </Row>

        <Column gap="xs">
          <Row gap="sm" align="center">
            {activity ? (
              <Icon name={activity.symbol} size={20} tint={ramp.text} effect="bounce" trigger={current.key} />
            ) : null}
            <Text variant="display" numberOfLines={1} style={{ flex: 1 }}>
              {current.title ?? activity?.name ?? t('today.untitled')}
            </Text>
          </Row>
          <Text variant="callout" color="secondary">
            {formatRange(current.startMinute, current.endMinute)}
          </Text>
        </Column>

        <Column gap="sm">
          <ProgressBar value={done ? 1 : snapshot.progress} tint={ramp.base} height={8} />
          <Row align="center" justify="space-between">
            <Text variant="caption" color="secondary">
              {t('today.timeLeft', { duration: formatDuration(snapshot.remainingMin) })}
            </Text>
            <DoneButton done={done} ramp={ramp} onPress={toggle} />
          </Row>
        </Column>

        <NowActions segment={current} activity={activity} ramp={ramp} timeZone={timeZone} />

        <NextUp snapshot={snapshot} />
      </Column>
    </GlassSurface>
  );
}
