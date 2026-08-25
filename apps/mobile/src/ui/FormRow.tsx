import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ROW_HEIGHT, useTheme } from '@/theme';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { Row } from './Stack';
import { Text } from './Text';

interface Props {
  label?: string;
  detail?: string;
  children?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  align?: 'center' | 'flex-start';
}

function Body({
  label,
  detail,
  children,
  showChevron,
  destructive,
  disabled,
  align = 'center',
}: Props) {
  const theme = useTheme();

  return (
    <Row
      gap="md"
      align={align}
      justify="space-between"
      style={{
        minHeight: ROW_HEIGHT,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.md,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {label ? (
        <Text variant="body" tint={destructive ? theme.color.danger : undefined}>
          {label}
        </Text>
      ) : null}

      <Row gap="sm" align="center" style={{ flexShrink: 1 }}>
        {children}
        {detail ? (
          <Text variant="body" color="secondary" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
        {showChevron ? (
          <Icon name="chevron.right" size={13} tint={theme.color.textTertiary} />
        ) : null}
      </Row>
    </Row>
  );
}

export function FormRow(props: Props) {
  if (!props.onPress || props.disabled) return <Body {...props} />;
  return (
    <Pressable onPress={props.onPress} haptic="selection">
      <Body {...props} />
    </Pressable>
  );
}

/** Full-width row for content that manages its own layout, e.g. a picker strip. */
export function FormBlock({ children, title }: { children: ReactNode; title?: string }) {
  const theme = useTheme();

  return (
    <View style={{ paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md }}>
      {title ? (
        <Text variant="callout" color="secondary" style={{ marginBottom: theme.spacing.sm }}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}
