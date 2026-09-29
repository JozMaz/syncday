import type { LocalDate } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';
import { cancelOccurrence, clearMark, deleteRule, duplicateRuleOnDate, markOccurrence } from '@/db';
import type { EventAction } from './eventActions';

export type RunEventAction = (
  action: Exclude<EventAction, 'cancel'>,
  ruleId: string,
  date: LocalDate,
) => void;

/** A copy always lands in the caller's own schedule, never back in the group. */
const COPY_TARGET = null;

export function useEventActions(): RunEventAction {
  const router = useRouter();

  const confirmDelete = useCallback((ruleId: string) => {
    Alert.alert('Delete event?', 'This removes it from every day it appears on.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteRule(ruleId) },
    ]);
  }, []);

  return useCallback(
    (action, ruleId, date) => {
      switch (action) {
        case 'done':
          void markOccurrence(ruleId, date, 'done');
          return;
        case 'missed':
          void markOccurrence(ruleId, date, 'skipped');
          return;
        case 'unmark':
          void clearMark(ruleId, date);
          return;
        case 'edit':
          router.push({ pathname: '/event/[id]/edit', params: { id: ruleId, date } });
          return;
        case 'duplicate':
          void duplicateRuleOnDate(ruleId, date, COPY_TARGET);
          return;
        case 'skip':
          void cancelOccurrence(ruleId, date);
          return;
        case 'delete':
          confirmDelete(ruleId);
          return;
      }
    },
    [router, confirmDelete],
  );
}
