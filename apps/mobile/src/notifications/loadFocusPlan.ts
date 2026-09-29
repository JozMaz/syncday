import { advanceFocus, planFocusNotifications, type PlannedNotification } from '@scheduler/core';
import { readFocus } from '@/features/focus/focusStore';

export function loadFocusPlan(now: Date): PlannedNotification[] {
  const session = readFocus();
  if (!session) return [];
  return planFocusNotifications(advanceFocus(session.state, now.getTime()), now.getTime());
}
