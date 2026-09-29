import { View } from 'react-native';
import { GUTTER, ROW_HEIGHT, useTheme } from '@/theme';
import type { FormBlockProps, FormRowProps } from './FormRow.types';
import { Pressable } from './Pressable';
import { Row } from './Stack';
import { Text } from './Text';

/** Android rows carry no chevron; a value sits on the end in the accent colour. */
function Body({ label, detail, children, destructive, disabled, align = 'center' }: FormRowProps) {
  const theme = useTheme();

  return (
    <Row
      gap="md"
      align={align}
      justify="space-between"
      style={{
        minHeight: ROW_HEIGHT,
        paddingHorizontal: GUTTER,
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
          <Text variant="body" color="accent" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </Row>
    </Row>
  );
}

export function FormRow(props: FormRowProps) {
  if (!props.onPress || props.disabled) return <Body {...props} />;
  return (
    <Pressable onPress={props.onPress} haptic="none">
      <Body {...props} />
    </Pressable>
  );
}

export function FormBlock({ children, title }: FormBlockProps) {
  const theme = useTheme();

  return (
    <View style={{ paddingHorizontal: GUTTER, paddingVertical: theme.spacing.md }}>
      {title ? (
        <Text variant="callout" color="secondary" style={{ marginBottom: theme.spacing.sm }}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}
