import { View } from 'react-native';
import { rampFor, useTheme, type ThemeDef } from '@/theme';
import { Column, Icon, Pressable, Text } from '@/ui';

interface Props {
  def: ThemeDef;
  selected: boolean;
  locked: boolean;
  onPress: () => void;
}

/** A thumbnail of the theme in the current scheme: page, a card, an accent bar. */
export function ThemeCard({ def, selected, locked, onPress }: Props) {
  const theme = useTheme();
  const n = def.neutrals[theme.scheme];
  const accent = rampFor(def.accent[theme.scheme], theme.scheme).base;

  return (
    <Pressable onPress={onPress} haptic="selection" scaleOnPress dimOnPress={false}>
      <Column gap="xs" align="center">
        <View
          style={{
            width: 78,
            height: 104,
            borderRadius: theme.radius.md,
            backgroundColor: n.bg,
            borderWidth: selected ? 2.5 : 1,
            borderColor: selected ? theme.color.accent : theme.color.separator,
            padding: 8,
            gap: 6,
          }}
        >
          <View style={{ height: 8, width: 36, borderRadius: 4, backgroundColor: n.text, opacity: 0.8 }} />
          <View style={{ flex: 1, borderRadius: 8, backgroundColor: n.surface, padding: 6, gap: 4 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: accent }} />
            <View style={{ height: 5, width: '70%', borderRadius: 3, backgroundColor: n.textTertiary }} />
            <View style={{ height: 5, width: '50%', borderRadius: 3, backgroundColor: n.textTertiary }} />
          </View>
          {locked ? (
            <View style={{ position: 'absolute', top: 6, right: 6 }}>
              <Icon name="lock.fill" size={11} tint={n.textSecondary} />
            </View>
          ) : null}
        </View>
        <Text variant="caption" color={selected ? 'accent' : 'secondary'}>
          {def.name}
        </Text>
      </Column>
    </Pressable>
  );
}
