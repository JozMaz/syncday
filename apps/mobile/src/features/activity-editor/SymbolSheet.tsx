import { useMemo, useState } from 'react';
import { Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SFSymbol } from 'sf-symbols-typescript';
import { t } from '@/i18n';
import { GUTTER, useTheme } from '@/theme';
import { Icon, Pressable, Row, Text } from '@/ui';
import { filterSymbolGroups } from './symbolSearch';
import { SYMBOL_GROUPS } from './symbols';
import { SymbolPicker } from './SymbolPicker';
import { SymbolSearchField } from './SymbolSearchField';

interface Props {
  visible: boolean;
  value: string;
  tint: string;
  onPick: (symbol: SFSymbol) => void;
  onClose: () => void;
}

/** Every icon in one sheet, searchable; picking one closes it. */
export function SymbolSheet({ visible, value, tint, onPick, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const groups = useMemo(() => filterSymbolGroups(SYMBOL_GROUPS, query), [query]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: theme.color.bg }}>
        <Row
          align="center"
          justify="space-between"
          style={{
            paddingHorizontal: GUTTER,
            // A page sheet sits below the status bar on iOS; Android draws edge to edge.
            paddingTop: theme.spacing.lg + (Platform.OS === 'android' ? insets.top : 0),
            paddingBottom: theme.spacing.md,
          }}
        >
          <Text variant="title">{t('icons.title')}</Text>
          <Pressable haptic="none" hitSlop={12} onPress={close} accessibilityLabel={t('common.close')}>
            <Icon name="xmark.circle.fill" size={26} tint={theme.color.textTertiary} />
          </Pressable>
        </Row>

        <View style={{ paddingHorizontal: GUTTER, paddingBottom: theme.spacing.md }}>
          <SymbolSearchField value={query} onChange={setQuery} />
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: insets.bottom + theme.spacing.xl }}
        >
          {groups.length === 0 ? (
            <Text variant="body" color="secondary" align="center" style={{ marginTop: theme.spacing.xxl }}>
              {t('icons.none')}
            </Text>
          ) : (
            <SymbolPicker
              value={value}
              tint={tint}
              groups={groups}
              onChange={(symbol) => {
                onPick(symbol);
                close();
              }}
            />
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
