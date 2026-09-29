import { formatMinutes } from '@scheduler/core';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

interface Props {
  hours: number[];
  y: (minute: number) => number;
  labelWidth: number;
}

/** Hour lines across the whole slice, labelled in the left margin. */
export function HourGrid({ hours, y, labelWidth }: Props) {
  const theme = useTheme();

  return hours.map((minute) => (
    <View key={minute} pointerEvents="none" style={{ position: 'absolute', top: y(minute), left: 0, right: 0 }}>
      <View
        style={{ marginLeft: labelWidth, height: StyleSheet.hairlineWidth, backgroundColor: theme.color.separator }}
      />
      <Text variant="mono" color="tertiary" style={{ position: 'absolute', top: -8, left: 0 }}>
        {formatMinutes(minute)}
      </Text>
    </View>
  ));
}
