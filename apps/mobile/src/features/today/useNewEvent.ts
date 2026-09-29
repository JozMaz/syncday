import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useScope } from './ScopeContext';
import { useSelectedDate } from './SelectedDateContext';

/** A new event on the day being viewed, in the group being viewed. */
export function useNewEvent() {
  const router = useRouter();
  const { date } = useSelectedDate();
  const { target } = useScope();

  return useCallback(
    () =>
      router.push({
        pathname: '/event/new',
        params: target ? { date, groupId: target } : { date },
      }),
    [router, date, target],
  );
}
