import { formatMinutes } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';
import { Text } from '@/ui';
import { RAIL_WIDTH } from './layout';

interface Props {
  startMinute: number;
  endMinute: number;
  tint: string;
  continuesFromPrevDay?: boolean;
  continuesToNextDay?: boolean;
}

export function TimeRail({
  startMinute,
  endMinute,
  tint,
  continuesFromPrevDay,
  continuesToNextDay,
}: Props) {
  const theme = useTheme();

  return (
    <View style={{ width: RAIL_WIDTH, justifyContent: 'space-between', paddingVertical: 2 }}>
      <Text variant="mono" color={continuesFromPrevDay ? 'tertiary' : 'secondary'}>
        {formatMinutes(startMinute)}
      </Text>

      <View
        style={{
          position: 'absolute',
          left: RAIL_WIDTH - 9,
          top: 18,
          bottom: 18,
          width: 2,
          borderRadius: 1,
          backgroundColor: tint,
          opacity: 0.35,
        }}
      />

      <Text variant="mono" color={continuesToNextDay ? 'tertiary' : 'secondary'}>
        {formatMinutes(endMinute)}
      </Text>
    </View>
  );
}
