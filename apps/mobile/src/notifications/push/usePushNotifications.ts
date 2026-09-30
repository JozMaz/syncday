import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { kv } from '@/storage/kv';
import { syncNow } from '@/sync';
import { registerForPush } from './registerForPush';
import { pushRoute, type PushData } from './pushRoute';

const HANDLED_KEY = 'push.lastOpened';

const isRemote = (notification: Notifications.Notification) => {
  const trigger = notification.request.trigger;
  return Boolean(trigger && 'type' in trigger && trigger.type === 'push');
};

/**
 * Keeps this device registered and acts on server notifications: one arriving
 * means the account changed, so sync; one tapped opens what it is about.
 */
export function usePushNotifications() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    void registerForPush();
    const tokens = Notifications.addPushTokenListener(() => void registerForPush());
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void registerForPush();
    });
    const received = Notifications.addNotificationReceivedListener((notification) => {
      if (isRemote(notification)) void syncNow();
    });
    return () => {
      tokens.remove();
      foreground.remove();
      received.remove();
    };
  }, []);

  useEffect(() => {
    if (!response || !isRemote(response.notification)) return;
    const key = `${response.notification.request.identifier}@${response.notification.date}`;
    if (kv.get(HANDLED_KEY) === key) return;
    kv.set(HANDLED_KEY, key);

    const route = pushRoute(response.notification.request.content.data as PushData);
    void syncNow().finally(() => {
      if (route) router.push(route);
    });
  }, [response, router]);
}
