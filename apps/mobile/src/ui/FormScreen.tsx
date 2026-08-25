import { type ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTENT_BOTTOM, GUTTER, useTheme } from '@/theme';
import { ContentWidthProvider } from './ContentWidth';
import { Column } from './Stack';

interface Props {
  children: ReactNode;
}

export function FormScreen({ children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [contentWidth, setContentWidth] = useState<number | null>(null);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onLayout={(event) => setContentWidth(event.nativeEvent.layout.width - GUTTER * 2)}
        contentContainerStyle={{
          paddingHorizontal: GUTTER,
          paddingTop: theme.spacing.lg,
          paddingBottom: CONTENT_BOTTOM + insets.bottom,
        }}
      >
        <ContentWidthProvider value={contentWidth}>
          <Column gap="xl" style={contentWidth ? { width: contentWidth } : undefined}>
            {children}
          </Column>
        </ContentWidthProvider>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
