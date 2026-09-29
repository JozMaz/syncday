import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useEntitlement } from '@/entitlements';
import {
  useHabitLogs,
  useHabits,
  useMarks,
  useNow,
  useScheduleSource,
  useSettings,
} from '@/hooks';
import { registerNotificationRefresh } from './backgroundTask';
import { handleLaunchResponse } from './responses';
import { syncNotifications } from './scheduler';

/**
 * Re-plans on every data change and on foreground; the fingerprint check inside
 * `syncNotifications` makes the no-op case cheap.
 */
export function useNotificationSync() {
  const { rules, overrides } = useScheduleSource();
  const settings = useSettings();
  const habits = useHabits();
  const logs = useHabitLogs(useNow(settings.timeZone).date);
  const marks = useMarks();
  const { plan } = useEntitlement();

  useEffect(() => {
    void registerNotificationRefresh();
    void handleLaunchResponse();
  }, []);

  useEffect(() => {
    void syncNotifications();
  }, [rules, overrides, settings, habits, logs, marks, plan]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncNotifications();
    });
    return () => subscription.remove();
  }, []);
}
