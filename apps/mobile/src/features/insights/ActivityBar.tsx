import { formatDuration, type Activity, type ActivityTotal } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Column, Icon, Row, ROW_INSET, Text } from '@/ui';

interface Props {
  total: ActivityTotal;
  activity: Activity | undefined;
}

export function ActivityBar({ total, activity }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(activity?.color ?? 'graphite');

  return (
    <Column gap="xs" style={{ paddingHorizontal: ROW_INSET, paddingVertical: theme.spacing.sm }}>
      <Row gap="sm" align="center">
        <Icon name={activity?.symbol ?? 'circle.fill'} size={14} tint={ramp.text} />
        <Text variant="callout" numberOfLines={1} style={{ flex: 1 }}>
          {activity?.name ?? 'Removed activity'}
        </Text>
        <Text variant="callout" color="secondary">
          {formatDuration(total.minutes)}
        </Text>
      </Row>

      <Row gap="sm" align="center">
        <View
          style={{
            flex: 1,
            height: 8,
            borderRadius: 4,
            backgroundColor: theme.color.surfaceSunken,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${Math.max(2, total.share * 100)}%`,
              height: '100%',
              borderRadius: 4,
              backgroundColor: ramp.base,
            }}
          />
        </View>
        <Text variant="caption" color="tertiary" style={{ width: 38, textAlign: 'right' }}>
          {Math.round(total.share * 100)}%
        </Text>
      </Row>
    </Column>
  );
}
