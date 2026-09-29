import { type ReactNode, useState } from 'react';
import { Platform } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTENT_BOTTOM, GUTTER, useTheme } from '@/theme';
import { BleedProvider } from './Bleed';
import { ContentWidthProvider } from './ContentWidth';
import { Column } from './Stack';

/** Android lists sit in full-width bands with a narrow grey gap between them. */
const SECTION_GAP = Platform.OS === 'android' ? 'md' : 'xl';

interface Props {
  children: ReactNode;
}

export function FormScreen({ children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [contentWidth, setContentWidth] = useState<number | null>(null);

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1 }}
      bottomOffset={theme.spacing.lg}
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
        <BleedProvider value={GUTTER}>
          <Column gap={SECTION_GAP} style={contentWidth ? { width: contentWidth } : undefined}>
            {children}
          </Column>
        </BleedProvider>
      </ContentWidthProvider>
    </KeyboardAwareScrollView>
  );
}
