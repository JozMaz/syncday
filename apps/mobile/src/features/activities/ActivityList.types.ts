import type { Activity } from '@scheduler/core';

export interface ActivityListProps {
  activities: readonly Activity[];
  /** `to` counts positions before the row is lifted out, as SwiftUI's `onMove` does. */
  onMove: (from: number, to: number) => void;
  onDelete: (activity: Activity) => void;
  onSelect: (activity: Activity) => void;
}
