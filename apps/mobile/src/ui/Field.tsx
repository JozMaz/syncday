import { forwardRef } from 'react';
import { TextInput, type TextInputProps, View } from 'react-native';
import { useTheme } from '@/theme';
import { Input } from './Input';
import { Column } from './Stack';
import { Text } from './Text';

interface Props extends TextInputProps {
  label: string;
  error?: string;
}

/**
 * One labelled field. The error sits under it rather than in a banner, so a
 * form with several problems points at each one.
 */
export const Field = forwardRef<TextInput, Props>(function Field(
  { label, error, style, ...input },
  ref,
) {
  const theme = useTheme();

  return (
    <Column gap="xs">
      <Text variant="caption" color="tertiary">
        {label.toUpperCase()}
      </Text>

      <View
        style={{
          backgroundColor: theme.color.surface,
          borderRadius: theme.radius.md,
          borderWidth: 1,
          borderColor: error ? theme.color.danger : theme.color.separator,
          paddingHorizontal: theme.spacing.md,
        }}
      >
        <Input
          ref={ref}
          placeholderTextColor={theme.color.textTertiary}
          style={[
            { ...theme.type.body, color: theme.color.text, height: 46 },
            style,
          ]}
          {...input}
        />
      </View>

      {error ? (
        <Text variant="caption" tint={theme.color.danger}>
          {error}
        </Text>
      ) : null}
    </Column>
  );
});
