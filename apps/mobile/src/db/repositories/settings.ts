import { DEFAULT_SETTINGS, deviceTimeZone, type UserSettings } from '@scheduler/core';
import { eq } from 'drizzle-orm';
import { db } from '../client';
import { created, touched } from '../mutation';
import { SETTINGS_ROW_ID, userSettings, type UserSettingsRow } from '../schema';

export const settingsQuery = db
  .select()
  .from(userSettings)
  .where(eq(userSettings.id, SETTINGS_ROW_ID));

export function toSettings(row: UserSettingsRow): UserSettings {
  return {
    themeMode: row.themeMode,
    accentLight: row.accentLight,
    accentDark: row.accentDark,
    weekStart: row.weekStart,
    defaultReminders: row.defaultReminders,
    quietHours: {
      enabled: row.quietHoursEnabled,
      fromMinute: row.quietHoursFrom,
      toMinute: row.quietHoursTo,
    },
    briefingMinute: row.briefingMinute,
    reviewMinute: row.reviewMinute,
    themeId: row.themeId,
    timeZone: deviceTimeZone(),
  };
}

export const FALLBACK_SETTINGS: UserSettings = {
  ...DEFAULT_SETTINGS,
  timeZone: deviceTimeZone(),
};

export async function ensureSettings() {
  const [existing] = await settingsQuery.limit(1);
  if (existing) return;

  await db.insert(userSettings).values(
    created({
      id: SETTINGS_ROW_ID,
      themeMode: DEFAULT_SETTINGS.themeMode,
      accentLight: DEFAULT_SETTINGS.accentLight,
      accentDark: DEFAULT_SETTINGS.accentDark,
      weekStart: DEFAULT_SETTINGS.weekStart,
      defaultReminders: DEFAULT_SETTINGS.defaultReminders,
      quietHoursEnabled: DEFAULT_SETTINGS.quietHours.enabled,
      quietHoursFrom: DEFAULT_SETTINGS.quietHours.fromMinute,
      quietHoursTo: DEFAULT_SETTINGS.quietHours.toMinute,
      briefingMinute: DEFAULT_SETTINGS.briefingMinute,
      reviewMinute: DEFAULT_SETTINGS.reviewMinute,
      themeId: DEFAULT_SETTINGS.themeId,
      onboardedAt: null,
    }),
  );
}

type SettingsPatch = Partial<Omit<UserSettingsRow, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>>;

export async function updateSettings(patch: SettingsPatch) {
  await db.update(userSettings).set(touched(patch)).where(eq(userSettings.id, SETTINGS_ROW_ID));
}

export async function markOnboarded() {
  await updateSettings({ onboardedAt: new Date().toISOString() });
}
