import { ActivityIndicator } from 'react-native';
import { useTheme } from '@/theme';
import { Pressable } from './Pressable';
import { Row } from './Stack';
import { Text } from './Text';

interface Props {
  label: string;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
  /** Fill colour; the accent by default. */
  tint?: string;
}

/** The accent-filled action, sized to match the provider sign-in buttons. */
export function FilledButton({ label, busy, disabled, onPress, tint }: Props) {
  const theme = useTheme();
  const inactive = busy || disabled;

  return (
    <Pressable
      disabled={inactive}
      haptic="light"
      onPress={onPress}
      style={{
        height: 50,
        borderRadius: theme.radius.md,
        backgroundColor: tint ?? theme.color.accent,
        opacity: inactive ? 0.5 : 1,
      }}
    >
      <Row align="center" justify="center" gap="sm" style={{ flex: 1 }}>
        {busy ? <ActivityIndicator color={theme.color.onAccent} /> : null}
        <Text variant="headline" tint={theme.color.onAccent} style={{ fontSize: 19 }}>
          {label}
        </Text>
      </Row>
    </Pressable>
  );
}
