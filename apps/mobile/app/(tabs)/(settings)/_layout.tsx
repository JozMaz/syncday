import { Stack } from 'expo-router';
import { t } from '@/i18n';

/**
 * Everything reached from Settings is pushed, not presented: a settings tree is
 * something you walk into and back out of. The large title belongs to the root
 * of that tree; the screens under it carry inline ones.
 */
export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerTransparent: true }}>
      <Stack.Screen
        name="settings"
        options={{ title: t('settings.title'), headerLargeTitleEnabled: true }}
      />
    </Stack>
  );
}
