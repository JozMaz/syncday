import { View } from 'react-native';
import { Text } from '@/ui';
import { HOUR_MARKS, position } from './timelineScale';

export function HourRuler({ inset }: { inset: number }) {
  return (
    <View style={{ height: 14, marginLeft: inset }}>
      {HOUR_MARKS.map((hour) => (
        <Text
          key={hour}
          variant="caption"
          color="tertiary"
          style={{ position: 'absolute', left: `${position(hour * 60) * 100}%`, fontSize: 10, marginLeft: -8 }}
        >
          {String(hour)}
        </Text>
      ))}
    </View>
  );
}
