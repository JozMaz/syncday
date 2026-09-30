import type { Activity, ChecklistItem, DaySegment, MarkOutcome } from '@scheduler/core';
import { t } from '@/i18n';
import { useActionMenu } from '@/ui';
import { EventCard } from './EventCard';
import { useDoneToggle } from './useDoneToggle';
import { buildContextMenu } from './eventActions';
import { useEventActions } from './useEventActions';

interface Props {
  segment: DaySegment;
  activity: Activity | undefined;
  checklist: ChecklistItem[];
  conflicts: readonly DaySegment[] | undefined;
  hideGroup: boolean;
  repeats: boolean;
  canEdit: boolean;
  mark: MarkOutcome | null;
  /** False for a day still ahead: nothing there can be done yet. */
  markable: boolean;
  nowProgress: number | null;
  onPress: () => void;
}

/** The card, with its actions in the system menu on a long press, the same as a habit tile. */
export function EventPressable({
  segment,
  activity,
  checklist,
  conflicts,
  hideGroup,
  repeats,
  canEdit,
  mark,
  markable,
  nowProgress,
  onPress,
}: Props) {
  const showMenu = useActionMenu();
  const runAction = useEventActions();
  const { ruleId, occurrenceDate } = segment;

  const done = useDoneToggle(segment, mark);

  const openMenu = () =>
    showMenu({
      title: segment.title ?? activity?.name,
      cancelLabel: t('common.cancel'),
      options: buildContextMenu(repeats, canEdit, markable ? done.mark : undefined).map(
        (entry) => ({
          label: entry.title,
          destructive: entry.destructive,
          onPress: () => runAction(entry.action, ruleId, occurrenceDate),
        }),
      ),
    });

  return (
    <EventCard
      segment={segment}
      activity={activity}
      checklist={checklist}
      conflicts={conflicts}
      hideGroup={hideGroup}
      mark={done.mark}
      nowProgress={nowProgress}
      onPress={onPress}
      onLongPress={openMenu}
      onToggleDone={markable ? done.toggle : undefined}
    />
  );
}
