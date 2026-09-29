import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { SchedulerAndroid } from '@/native/schedulerAndroid';

const allowed = () => SchedulerAndroid?.canScheduleExactAlarms() ?? true;

/**
 * Whether reminders can fire on the minute. Android 14 and later hold exact
 * alarms back until the person allows them, so this is rechecked on return
 * from Settings.
 */
export function useExactAlarms() {
  const [exact, setExact] = useState(allowed);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setExact(allowed());
    });
    return () => subscription.remove();
  }, []);

  return { exact, openSettings: () => SchedulerAndroid?.openExactAlarmSettings() };
}
