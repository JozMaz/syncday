import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { useGroupNotes, useGroups } from '@/hooks';
import { registeredPushToken, useViewerId } from '@/sync';
import { alertedUntil, markAlerted } from './seenNotes';

/**
 * Turns an announcement that just arrived by sync into a notification. The
 * first run only records where things stand, so old notes never ring. A device
 * registered for push already hears about them from the server.
 */
export function useAnnouncementAlerts() {
  const notes = useGroupNotes();
  const viewerId = useViewerId();
  const { byId } = useGroups();

  useEffect(() => {
    const newest = notes[0]?.createdAt;
    if (!newest) return;
    const since = alertedUntil();
    markAlerted(newest);
    if (since === null || registeredPushToken()) return;

    for (const note of notes) {
      if (note.createdAt <= since || note.authorId === viewerId) continue;
      const group = note.groupId ? byId.get(note.groupId)?.group.name : undefined;
      void Notifications.scheduleNotificationAsync({
        content: { title: group ?? 'Announcement', body: note.text, data: { kind: 'note' } },
        trigger: { channelId: 'announcements' },
      });
    }
  }, [notes, viewerId, byId]);
}
