import { Stack, useRouter } from 'expo-router';
import { t } from '@/i18n';
import { headerActions } from '@/navigation/headerActions';
import { LARGE_TITLE, tabStackOptions } from '@/navigation/stackOptions';
import { useTheme } from '@/theme';

export default function ActivitiesLayout() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        title: t('activities.title'),
        ...tabStackOptions(theme),
        ...LARGE_TITLE,
        ...headerActions({
          right: [
            {
              label: t('activities.new'),
              sf: 'plus',
              variant: 'prominent',
              standalone: false,
              floating: true,
              onPress: () => router.push('/activity/new'),
            },
          ],
        }),
      }}
    />
  );
}
