import { useLocalSearchParams } from 'expo-router';
import { useActivities } from '@/hooks';
import { t } from '@/i18n';
import type { FocusMeta } from './useFocusSession';

type Params = { ruleId?: string; activityId?: string; title?: string };

/** What the session is about, from whichever screen opened it. */
export function useFocusMeta(): FocusMeta {
  const params = useLocalSearchParams<Params>();
  const { byId } = useActivities();
  const activity = params.activityId ? byId.get(params.activityId) : undefined;

  return {
    title: params.title || activity?.name || t('focus.title'),
    symbol: activity?.symbol ?? 'scope',
    color: activity?.color ?? 'coral',
    activityId: activity?.id ?? null,
    ruleId: params.ruleId ?? null,
  };
}
