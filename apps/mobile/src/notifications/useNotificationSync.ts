import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useScheduleSource, useSettings } from '@/hooks';
import { registerNotificationRefresh } from './backgroundTask';
import { syncNotifications } from './scheduler';

/**
 * Re-plans on every data change and on foreground; the fingerprint check inside
 * `syncNotifications` makes the no-op case cheap.
 */
export function useNotificationSync() {
  const { rules, overrides } = useScheduleSource();
  const settings = useSettings();

  useEffect(() => {
    void registerNotificationRefresh();
  }, []);

  useEffect(() => {
    void syncNotifications();
  }, [rules, overrides, settings]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncNotifications();
    });
    return () => subscription.remove();
  }, []);
}
