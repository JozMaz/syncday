import { formatDuration, formatRange, type NowSnapshot } from '@scheduler/core';
import { View } from 'react-native';
import { useActivities } from '@/hooks';
import { useTheme } from '@/theme';
import { t } from '@/i18n';
import { Column, GlassSurface, Icon, ProgressBar, Row, Text } from '@/ui';

interface Props {
  snapshot: NowSnapshot;
}

function NextUp({ snapshot }: Props) {
  const { byId } = useActivities();
  const theme = useTheme();
  if (!snapshot.next) return null;

  const activity = byId.get(snapshot.next.activityId);
  const label = snapshot.next.title ?? activity?.name ?? t('today.untitled');

  return (
    <Row gap="sm" align="center">
      <Icon name="arrow.down" size={12} tint={theme.color.textSecondary} />
      <Text variant="caption" color="secondary" numberOfLines={1} style={{ flex: 1 }}>
        {t('today.nextIn', { title: label, duration: formatDuration(snapshot.untilNextMin ?? 0) })}
      </Text>
    </Row>
  );
}

function IdleState({ snapshot }: Props) {
  return (
    <Column gap="sm">
      <Text variant="caption" color="tertiary">
        {t('today.idle')}
      </Text>
      <Text variant="title">{t('today.idleTitle')}</Text>
      <NextUp snapshot={snapshot} />
    </Column>
  );
}

export function NowCard({ snapshot }: Props) {
  const theme = useTheme();
  const { byId } = useActivities();
  const { current } = snapshot;

  if (!current) {
    return (
      <GlassSurface padded radius="xl">
        <IdleState snapshot={snapshot} />
      </GlassSurface>
    );
  }

  const activity = byId.get(current.activityId);
  const ramp = theme.ramp(activity?.color ?? 'graphite');

  return (
    <GlassSurface padded radius="xl">
      <Column gap="md">
        <Row gap="sm" align="center">
          <View
            style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: ramp.base }}
          />
          <Text variant="caption" color="tertiary">
            {t('today.now')}
          </Text>
        </Row>

        <Column gap="xs">
          <Row gap="sm" align="center">
            {activity ? <Icon name={activity.symbol} size={20} tint={ramp.text} /> : null}
            <Text variant="display" numberOfLines={1} style={{ flex: 1 }}>
              {current.title ?? activity?.name ?? t('today.untitled')}
            </Text>
          </Row>
          <Text variant="callout" color="secondary">
            {formatRange(current.startMinute, current.endMinute)}
          </Text>
        </Column>

        <Column gap="sm">
          <ProgressBar value={snapshot.progress} tint={ramp.base} height={8} />
          <Text variant="caption" color="secondary">
            {t('today.timeLeft', { duration: formatDuration(snapshot.remainingMin) })}
          </Text>
        </Column>

        <NextUp snapshot={snapshot} />
      </Column>
    </GlassSurface>
  );
}
