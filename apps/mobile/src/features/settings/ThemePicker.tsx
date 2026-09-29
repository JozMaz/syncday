import { effectiveThemeId, type ThemeId } from '@scheduler/core';
import { ScrollView } from 'react-native';
import { updateSettings } from '@/db';
import { useEntitlement } from '@/entitlements';
import { usePaywall } from '@/features/premium';
import { THEMES, useThemeSettings, type ThemeDef } from '@/theme';
import { Row } from '@/ui';
import { ThemeCard } from './ThemeCard';

/** Picking a theme also brings its accents, which stay adjustable afterwards. */
const apply = (def: ThemeDef) =>
  void updateSettings({
    themeId: def.id,
    accentLight: def.accent.light,
    accentDark: def.accent.dark,
  });

export function ThemePicker() {
  const settings = useThemeSettings();
  const { plan, can } = useEntitlement();
  const openPaywall = usePaywall();
  const current: ThemeId = effectiveThemeId(settings.themeId, plan);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Row gap="md">
        {THEMES.map((def) => {
          const locked = def.id !== 'default' && !can('themes');
          return (
            <ThemeCard
              key={def.id}
              def={def}
              selected={def.id === current}
              locked={locked}
              onPress={() => (locked ? openPaywall('themes') : apply(def))}
            />
          );
        })}
      </Row>
    </ScrollView>
  );
}
