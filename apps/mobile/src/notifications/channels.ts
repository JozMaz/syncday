import type { NotificationKind } from '@scheduler/core';
import * as Notifications from 'expo-notifications';
import { t, type TranslationKey } from '@/i18n';

export type ChannelId = 'reminders' | 'habits' | 'digest' | 'focus' | 'announcements';

const CHANNELS: Record<ChannelId, { name: TranslationKey; importance: Notifications.AndroidImportance }> = {
  reminders: { name: 'channels.reminders', importance: Notifications.AndroidImportance.HIGH },
  habits: { name: 'channels.habits', importance: Notifications.AndroidImportance.DEFAULT },
  digest: { name: 'channels.digest', importance: Notifications.AndroidImportance.DEFAULT },
  focus: { name: 'channels.focus', importance: Notifications.AndroidImportance.HIGH },
  announcements: { name: 'channels.announcements', importance: Notifications.AndroidImportance.HIGH },
};

export const CHANNEL_FOR: Record<NotificationKind, ChannelId> = {
  event: 'reminders',
  habit: 'habits',
  digest: 'digest',
  focus: 'focus',
};

/**
 * Android files every notification under a channel the person can silence on
 * its own, and needs them before the permission prompt. A no-op on iOS.
 */
export async function ensureChannels(): Promise<void> {
  await Promise.all(
    (Object.keys(CHANNELS) as ChannelId[]).map((id) =>
      Notifications.setNotificationChannelAsync(id, {
        name: t(CHANNELS[id].name),
        importance: CHANNELS[id].importance,
      }),
    ),
  );
}
