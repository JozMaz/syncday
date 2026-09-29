import { View } from 'react-native';
import { ROW_HEIGHT, useTheme } from '@/theme';
import type { FormBlockProps, FormRowProps } from './FormRow.types';
import { Chevron } from './Chevron';
import { Pressable } from './Pressable';
import { ROW_INSET } from './rowInset';
import { Row } from './Stack';
import { Text } from './Text';

function Body({
  label,
  detail,
  children,
  showChevron,
  destructive,
  disabled,
  align = 'center',
}: FormRowProps) {
  const theme = useTheme();

  return (
    <Row
      gap="md"
      align={align}
      justify="space-between"
      style={{
        minHeight: ROW_HEIGHT,
        paddingHorizontal: ROW_INSET,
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
        {showChevron ? <Chevron /> : null}
      </Row>
    </Row>
  );
}

export function FormRow(props: FormRowProps) {
  if (!props.onPress || props.disabled) return <Body {...props} />;
  return (
    <Pressable onPress={props.onPress} haptic="selection">
      <Body {...props} />
    </Pressable>
  );
}

/** Full-width row for content that manages its own layout, e.g. a picker strip. */
export function FormBlock({ children, title }: FormBlockProps) {
  const theme = useTheme();

  return (
    <View style={{ paddingHorizontal: ROW_INSET, paddingVertical: theme.spacing.md }}>
      {title ? (
        <Text variant="callout" color="secondary" style={{ marginBottom: theme.spacing.sm }}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}
