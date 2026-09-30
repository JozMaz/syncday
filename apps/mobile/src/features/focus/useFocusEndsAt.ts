import { useLocalSearchParams } from 'expo-router';

/** When the event the session was started from ends, if it was started from one. */
export function useFocusEndsAt(): number | null {
  const { endsAt } = useLocalSearchParams<{ endsAt?: string }>();
  const value = Number(endsAt);
  return Number.isFinite(value) && value > 0 ? value : null;
}
