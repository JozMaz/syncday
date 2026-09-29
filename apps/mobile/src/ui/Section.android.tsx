import { View } from 'react-native';
import { useTheme } from '@/theme';
import { useBleed } from './Bleed';
import type { SectionProps } from './Section.types';
import { Text } from './Text';

/**
 * A white band with its title inside it in the accent colour, the footer on
 * the grey page below: how Android settings lists (and Telegram's) group rows.
 */
export function Section({ title, footer, children }: SectionProps) {
  const theme = useTheme();
  const bleed = useBleed();

  return (
    <View style={{ marginHorizontal: -bleed }}>
      <View
        style={{
          backgroundColor: theme.color.surface,
          paddingHorizontal: bleed,
          paddingTop: title ? 0 : theme.spacing.sm,
          paddingBottom: theme.spacing.sm,
          borderRadius: bleed ? 0 : theme.radius.lg,
        }}
      >
        {title ? (
          <Text
            variant="callout"
            tint={theme.color.accentText}
            style={{ fontWeight: '500', paddingTop: theme.spacing.lg, paddingBottom: theme.spacing.sm }}
          >
            {title}
          </Text>
        ) : null}
        {children}
      </View>

      {footer ? (
        <Text
          variant="caption"
          color="secondary"
          style={{ paddingHorizontal: bleed || theme.spacing.xs, paddingTop: theme.spacing.sm }}
        >
          {footer}
        </Text>
      ) : null}
    </View>
  );
}
