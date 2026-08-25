import { Stack } from 'expo-router';
import { t } from '@/i18n';

export default function SettingsLayout() {
  return (
    <Stack
      screenOptions={{
        title: t('settings.title'),
        headerLargeTitleEnabled: true,
        headerTransparent: true,
      }}
    />
  );
}
