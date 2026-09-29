import type { Activity } from '@scheduler/core';
import { Pressable, View } from 'react-native';
import { useReorderableDrag } from 'react-native-reorderable-list';
import { GUTTER, useTheme } from '@/theme';
import { Icon, Row, Text } from '@/ui';

interface Props {
  activity: Activity;
  onPress: () => void;
  onLongPress: () => void;
}

export const TILE = 36;
const HANDLE = 48;

/** A list row whose trailing handle lifts it for dragging, as Android reorderable lists do. */
export function ActivityRow({ activity, onPress, onLongPress }: Props) {
  const theme = useTheme();
  const drag = useReorderableDrag();
  const ramp = theme.ramp(activity.color);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      android_ripple={{ color: theme.color.ripple, foreground: true }}
      style={{ backgroundColor: theme.color.surface }}
    >
      <Row gap="lg" align="center" style={{ minHeight: 60, paddingLeft: GUTTER }}>
        <View
          style={{
            width: TILE,
            height: TILE,
            borderRadius: TILE / 2,
            backgroundColor: ramp.soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={activity.symbol} size={16} tint={ramp.text} />
        </View>
        <Text variant="body" style={{ flex: 1 }} numberOfLines={1}>
          {activity.name}
        </Text>
        <Pressable
          onPressIn={drag}
          accessibilityLabel="Reorder"
          android_ripple={{ color: theme.color.ripple, borderless: true, radius: 20 }}
          style={{ width: HANDLE, height: HANDLE, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="line.3.horizontal" size={18} tint={theme.color.textTertiary} />
        </Pressable>
      </Row>
    </Pressable>
  );
}
