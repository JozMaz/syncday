import { formatDuration, type NowSnapshot } from '@scheduler/core';
import { useActivities } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Row, Text } from '@/ui';

export function NextUp({ snapshot }: { snapshot: NowSnapshot }) {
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
