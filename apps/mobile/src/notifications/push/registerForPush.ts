import * as Notifications from 'expo-notifications';
import { savePushToken } from '@/sync';
import { hasNotificationPermission } from '../permissions';
import { pushProjectId } from './pushProjectId';

/**
 * Tells the server where to reach this device. Quietly does nothing until
 * notifications are allowed and the app belongs to an EAS project.
 */
export async function registerForPush(token?: string): Promise<void> {
  const projectId = pushProjectId();
  if (!projectId || !(await hasNotificationPermission())) return;

  try {
    const pushToken = token ?? (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await savePushToken(pushToken);
  } catch (error) {
    if (__DEV__) console.warn('Push registration skipped', error);
  }
}
