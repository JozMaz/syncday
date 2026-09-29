import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { sync } from '@/sync/engine';
import { syncNotifications } from './scheduler';

export const NOTIFICATION_REFRESH_TASK = 'scheduler.notifications.refresh';

TaskManager.defineTask(NOTIFICATION_REFRESH_TASK, async () => {
  try {
    // Pull first, so a goal set on another phone is scheduled here without opening the app.
    await sync().catch(() => undefined);
    await syncNotifications();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Keeps the rolling window moving forward even when the app is never opened. */
export async function registerNotificationRefresh() {
  const registered = await TaskManager.isTaskRegisteredAsync(NOTIFICATION_REFRESH_TASK);
  if (registered) return;

  await BackgroundTask.registerTaskAsync(NOTIFICATION_REFRESH_TASK, {
    minimumInterval: 60 * 12,
  });
}
