import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { reorderActivities } from '@/db';
import { useActivities } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Fab, Text } from '@/ui';
import { ActivityList } from './ActivityList';
import { moveByIndex } from './reorder';
import { useConfirmDeleteActivity } from './useConfirmDeleteActivity';

export function ActivitiesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { list } = useActivities();
  // The native list drops a swiped row before we are asked; a new key rebuilds
  // it from our data when the delete is called off.
  const [listKey, setListKey] = useState(0);
  const restoreList = useCallback(() => setListKey((key) => key + 1), []);

  const move = useCallback(
    (from: number, to: number) => {
      const ids = list.map((activity) => activity.id);
      void reorderActivities(moveByIndex(ids, from, to));
    },
    [list],
  );

  const confirmDelete = useConfirmDeleteActivity();

  const fab = (
    <Fab sf="plus" label={t('activities.new')} onPress={() => router.push('/activity/new')} />
  );

  if (list.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Column gap="xs" align="center">
          <Text variant="headline" color="secondary">
            {t('activities.emptyTitle')}
          </Text>
          <Text variant="caption" color="tertiary">
            {t('activities.emptyBody')}
          </Text>
        </Column>
        {fab}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.color.bg }}>
      <ActivityList
        key={listKey}
        activities={list}
        onMove={move}
        onDelete={(activity) => void confirmDelete(activity, { onKept: restoreList })}
        onSelect={(activity) =>
          router.push({ pathname: '/activity/[id]', params: { id: activity.id } })
        }
      />
      {fab}
    </View>
  );
}
