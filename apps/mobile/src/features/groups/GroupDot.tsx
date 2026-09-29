import { groupColour } from '@scheduler/core';
import { View } from 'react-native';
import { useTheme } from '@/theme';

/** The colour a group is known by everywhere: switcher, cards, badges. */
export function GroupDot({ groupId, size = 8 }: { groupId: string; size?: number }) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.ramp(groupColour({ id: groupId })).base,
      }}
    />
  );
}
