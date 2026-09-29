import { Stack } from 'expo-router';
import { t } from '@/i18n';
import { LARGE_TITLE, tabStackOptions } from '@/navigation/stackOptions';
import { useTheme } from '@/theme';

export default function InsightsLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        title: t('insights.title'),
        ...tabStackOptions(theme),
        ...LARGE_TITLE,
      }}
    />
  );
}
