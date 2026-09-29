import { Stack } from 'expo-router';
import { t } from '@/i18n';
import { LARGE_TITLE, tabStackOptions } from '@/navigation/stackOptions';
import { useTheme } from '@/theme';

/**
 * Everything reached from Settings is pushed, not presented: a settings tree is
 * something you walk into and back out of. The large title belongs to the root
 * of that tree; the screens under it carry inline ones.
 */
export default function SettingsLayout() {
  const theme = useTheme();

  return (
    <Stack screenOptions={tabStackOptions(theme)}>
      <Stack.Screen
        name="settings"
        options={{ title: t('settings.title'), ...LARGE_TITLE }}
      />
    </Stack>
  );
}
