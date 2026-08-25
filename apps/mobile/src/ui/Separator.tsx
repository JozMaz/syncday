import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';

interface Props {
  /** Inset applied to both ends, so the line never touches the card edges. */
  inset?: number;
}

/**
 * `hairlineWidth` is one physical pixel; a flat `1` renders three of them on a
 * 3x display, which reads as a heavy rule rather than an iOS separator.
 */
export function Separator({ inset = 0 }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        marginLeft: inset,
        marginRight: inset,
        backgroundColor: theme.color.separator,
      }}
    />
  );
}
