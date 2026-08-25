import type { UserSettings } from '@scheduler/core';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { FALLBACK_SETTINGS, settingsQuery, toSettings } from '@/db';

export function useSettings(): UserSettings {
  const { data } = useLiveQuery(settingsQuery);
  return useMemo(() => (data?.[0] ? toSettings(data[0]) : FALLBACK_SETTINGS), [data]);
}
