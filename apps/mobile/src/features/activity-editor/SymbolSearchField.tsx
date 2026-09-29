import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Input, Pressable } from '@/ui';

interface Props {
  value: string;
  onChange: (query: string) => void;
}

const HEIGHT = 40;

export function SymbolSearchField({ value, onChange }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        height: HEIGHT,
        borderRadius: HEIGHT / 2,
        paddingHorizontal: theme.spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        backgroundColor: theme.color.surfaceSunken,
      }}
    >
      <Icon name="magnifyingglass" size={15} tint={theme.color.textTertiary} />
      <Input
        value={value}
        onChangeText={onChange}
        placeholder={t('icons.search')}
        placeholderTextColor={theme.color.textTertiary}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={{ ...theme.type.body, color: theme.color.text, flex: 1 }}
      />
      {value ? (
        <Pressable haptic="none" hitSlop={10} onPress={() => onChange('')}>
          <Icon name="xmark.circle.fill" size={16} tint={theme.color.textTertiary} />
        </Pressable>
      ) : null}
    </View>
  );
}
