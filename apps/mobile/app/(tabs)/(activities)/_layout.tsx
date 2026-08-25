import { Stack, useRouter } from 'expo-router';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';

export default function ActivitiesLayout() {
  const router = useRouter();

  return (
    <Stack
      screenOptions={{
        title: t('activities.title'),
        headerLargeTitleEnabled: true,
        headerTransparent: true,
        unstable_headerRightItems: () => [
          headerButton({
            label: 'New activity',
            sf: 'plus',
            variant: 'prominent',
            standalone: false,
            onPress: () => router.push('/activity/new'),
          }),
        ],
      }}
    />
  );
}
