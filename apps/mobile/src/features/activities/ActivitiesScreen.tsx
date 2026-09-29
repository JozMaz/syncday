import type { Activity } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert, View } from 'react-native';
import { deleteActivity, reorderActivities } from '@/db';
import { useActivities } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Fab, Text } from '@/ui';
import { ActivityList } from './ActivityList';
import { moveByIndex } from './reorder';

export function ActivitiesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { list } = useActivities();

  const move = useCallback(
    (from: number, to: number) => {
      const ids = list.map((activity) => activity.id);
      void reorderActivities(moveByIndex(ids, from, to));
    },
    [list],
  );

  // Deleting takes a schedule's activity with it, so it always asks first.
  const confirmDelete = useCallback((activity: Activity) => {
    Alert.alert(
      t('activities.deleteTitle', { name: activity.name }),
      t('activities.deleteBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => void deleteActivity(activity.id),
        },
      ],
    );
  }, []);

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
        activities={list}
        onMove={move}
        onDelete={confirmDelete}
        onSelect={(activity) =>
          router.push({ pathname: '/activity/[id]', params: { id: activity.id } })
        }
      />
      {fab}
    </View>
  );
}
