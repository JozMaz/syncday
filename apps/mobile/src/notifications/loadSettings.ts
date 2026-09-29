import { FALLBACK_SETTINGS, settingsQuery, toSettings } from '@/db';

export async function loadSettings() {
  const [row] = await settingsQuery.limit(1);
  return row ? toSettings(row) : FALLBACK_SETTINGS;
}
