import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { overriddenFontSize, scaledLineHeight, useTheme, type TypeVariant } from '@/theme';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'inherit';
  tint?: string;
  align?: 'left' | 'center' | 'right';
}

export function Text({
  variant = 'body',
  color = 'primary',
  tint,
  align,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();

  const palette = {
    primary: theme.color.text,
    secondary: theme.color.textSecondary,
    tertiary: theme.color.textTertiary,
    accent: theme.color.accentText,
    danger: theme.color.danger,
    inherit: undefined,
  } as const;

  // A caller that changes only the size would otherwise keep the variant's own
  // line box, and the glyphs get clipped inside it.
  const flattened = StyleSheet.flatten(style);
  const lineHeight =
    flattened?.lineHeight === undefined
      ? scaledLineHeight(theme.type[variant], overriddenFontSize(flattened))
      : undefined;

  return (
    <RNText
      style={[
        theme.type[variant],
        { color: tint ?? palette[color], textAlign: align },
        style,
        lineHeight === undefined ? null : { lineHeight },
      ]}
      {...rest}
    />
  );
}
