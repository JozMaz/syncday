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

export interface ActionSheetPlan {
  options: string[];
  actions: EventAction[];
  cancelIndex: number;
  destructiveIndex: number;
}

/**
 * "Skip this day" only makes sense for a repeating event; on a one-off it would
 * be a second delete. Without the right to edit, the only thing left is taking a
 * personal copy. Building the list here keeps the index maths — which the native
 * sheet reports back — out of the component.
 */
export function buildActionSheet(repeats: boolean, canEdit = true): ActionSheetPlan {
  if (!canEdit) {
    return {
      options: ['Copy to my schedule', 'Cancel'],
      actions: ['duplicate', 'cancel'],
      cancelIndex: 1,
      destructiveIndex: -1,
    };
  }

  const actions: EventAction[] = ['edit', 'duplicate'];
  const options = ['Edit', 'Duplicate'];

  if (repeats) {
    actions.push('skip');
    options.push('Skip this day');
  }

  actions.push('delete', 'cancel');
  options.push('Delete', 'Cancel');

  return {
    options,
    actions,
    cancelIndex: options.length - 1,
    destructiveIndex: options.length - 2,
  };
}

export function actionAt(plan: ActionSheetPlan, index: number): EventAction {
  return plan.actions[index] ?? 'cancel';
}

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
 * The same choices as the sheet, shaped for the native context menu. Cancel is
 * absent because dismissing the menu already covers it. Leaving `mark` out
 * leaves out the marking entries, e.g. for a day not yet reached.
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
