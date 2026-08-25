import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useScheduleSource } from '@/hooks';
import { refreshWidgets } from './timeline';

export function useWidgetSync() {
  const { rules, overrides } = useScheduleSource();

  useEffect(() => {
    void refreshWidgets();
  }, [rules, overrides]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') void refreshWidgets();
    });
    return () => subscription.remove();
  }, []);
}
