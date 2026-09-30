import type { MarkOutcome } from '@scheduler/core';

export type EventAction =
  | 'done'
  | 'missed'
  | 'unmark'
  | 'edit'
  | 'duplicate'
  | 'skip'
  | 'delete'
  | 'cancel';

export interface MenuEntry {
  action: Exclude<EventAction, 'cancel'>;
  title: string;
  symbol: string;
  destructive: boolean;
}

/**
 * Marks are private, so even a read-only member of the group can tick an
 * event off for themselves.
 */
function markEntries(mark: MarkOutcome | null): MenuEntry[] {
  if (mark) {
    return [{ action: 'unmark', title: 'Not done', symbol: 'arrow.uturn.backward', destructive: false }];
  }
  return [
    { action: 'done', title: 'Mark done', symbol: 'checkmark.circle', destructive: false },
    { action: 'missed', title: "Didn't happen", symbol: 'xmark.circle', destructive: false },
  ];
}

/**
 * "Skip this day" only makes sense for a repeating event; on a one-off it would
 * be a second delete. Without the right to edit, the only thing left is taking a
 * personal copy. Cancel is absent because the menu adds its own. Leaving `mark`
 * out leaves out the marking entries, e.g. for a day not yet reached.
 */
export function buildContextMenu(
  repeats: boolean,
  canEdit = true,
  mark?: MarkOutcome | null,
): MenuEntry[] {
  const marking = mark === undefined ? [] : markEntries(mark);

  if (!canEdit) {
    return [
      ...marking,
      {
        action: 'duplicate',
        title: 'Copy to my schedule',
        symbol: 'plus.square.on.square',
        destructive: false,
      },
    ];
  }

  const entries: MenuEntry[] = [
    ...marking,
    { action: 'edit', title: 'Edit', symbol: 'pencil', destructive: false },
    { action: 'duplicate', title: 'Duplicate', symbol: 'plus.square.on.square', destructive: false },
  ];

  if (repeats) {
    entries.push({
      action: 'skip',
      title: 'Skip this day',
      symbol: 'calendar.badge.minus',
      destructive: false,
    });
  }

  entries.push({ action: 'delete', title: 'Delete', symbol: 'trash', destructive: true });
  return entries;
}
