import type { Activity } from '@scheduler/core';
import { useCallback } from 'react';
import { Alert } from 'react-native';
import { activityUsage, deleteActivity } from '@/db';
import { t } from '@/i18n';

interface Outcome {
  onDeleted?: () => void;
  /** Called when it is called off, including a tap outside the alert. */
  onKept?: () => void;
}

/**
 * Deleting an activity takes every plan built on it, on every day, so the
 * alert says how many before anything goes.
 */
export function useConfirmDeleteActivity() {
  return useCallback(async (activity: Activity, { onDeleted, onKept }: Outcome = {}) => {
    const uses = await activityUsage(activity.id);
    const body =
      uses === 0
        ? t('activities.deleteUnused')
        : uses === 1
          ? t('activities.deleteUsedOne')
          : t('activities.deleteUsed', { count: uses });

    Alert.alert(
      t('activities.deleteTitle', { name: activity.name }),
      body,
      [
        { text: t('common.cancel'), style: 'cancel', onPress: onKept },
        {
          text: uses === 0 ? t('common.delete') : t('activities.deleteWithPlans'),
          style: 'destructive',
          onPress: () => void deleteActivity(activity.id).then(onDeleted),
        },
      ],
      { cancelable: true, onDismiss: onKept },
    );
  }, []);
}
