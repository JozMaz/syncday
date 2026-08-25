import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { syncNotifications } from './scheduler';

export const NOTIFICATION_REFRESH_TASK = 'scheduler.notifications.refresh';

TaskManager.defineTask(NOTIFICATION_REFRESH_TASK, async () => {
  try {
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
