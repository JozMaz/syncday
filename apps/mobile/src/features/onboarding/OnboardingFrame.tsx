import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';

interface Props {
  children: ReactNode;
  /** Pinned to the bottom, above the home indicator. */
  footer: ReactNode;
  /** Inside a sheet the header already clears the notch. */
  inSheet?: boolean;
}

export function OnboardingFrame({ children, footer, inSheet }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: theme.color.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.xl,
          paddingTop: (inSheet ? 0 : insets.top) + theme.spacing.xl,
          paddingBottom: theme.spacing.xl,
          gap: theme.spacing.xl,
        }}
      >
        {children}
      </ScrollView>
      <View
        style={{
          paddingHorizontal: theme.spacing.xl,
          paddingTop: theme.spacing.md,
          paddingBottom: insets.bottom + theme.spacing.md,
          gap: theme.spacing.sm,
        }}
      >
        {footer}
      </View>
    </View>
  );
}
