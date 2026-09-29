import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useEntitlement } from '@/entitlements';
import { useHabitLogs, useHabits, useNow, useScheduleSource } from '@/hooks';
import { refreshHabitsWidget } from './habitsWidget';
import { refreshWidgets } from './timeline';

export function useWidgetSync() {
  const { rules, overrides } = useScheduleSource();
  const habits = useHabits();
  const logs = useHabitLogs(useNow().date);
  const { plan } = useEntitlement();

  useEffect(() => {
    void refreshWidgets();
  }, [rules, overrides]);

  useEffect(() => {
    void refreshHabitsWidget();
  }, [habits, logs, plan]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'background') return;
      void refreshWidgets();
      void refreshHabitsWidget();
    });
    return () => subscription.remove();
  }, []);
}
