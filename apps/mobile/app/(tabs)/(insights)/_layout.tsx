import { Stack } from 'expo-router';
import { t } from '@/i18n';

export default function InsightsLayout() {
  return (
    <Stack
      screenOptions={{
        title: t('insights.title'),
        headerLargeTitleEnabled: true,
        headerTransparent: true,
      }}
    />
  );
}
