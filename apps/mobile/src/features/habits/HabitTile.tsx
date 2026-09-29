import { canEditHabit, formatAmount, minuteOfDayIn, type LocalDate } from '@scheduler/core';
import { ActionSheetIOS } from 'react-native';
import { useRouter } from 'expo-router';
import { logHabit, undoLastLog } from '@/db';
import { useViewerId } from '@/sync';
import { useGroups, type HabitDay } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Ring, Text } from '@/ui';
import { FromLine } from './FromLine';
import { StreakFlame } from './StreakFlame';
import { RING_SIZE, TileFrame } from './TileFrame';

interface Props {
  day: HabitDay;
  date: LocalDate;
  timeZone: string;
}

export function HabitTile({ day, date, timeZone }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { habit, total, progress, met, streak } = day;
  const ramp = theme.ramp(habit.color);

  const viewerId = useViewerId();
  const log = () => void logHabit(habit, date, minuteOfDayIn(timeZone), habit.step);

  const { access } = useGroups();
  const editable = canEditHabit(habit, viewerId, habit.groupId ? access(habit.groupId) : undefined);
  const options = editable
    ? [t('habits.undo'), t('habits.edit'), t('common.cancel')]
    : [t('habits.undo'), t('common.cancel')];

  const openMenu = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      { title: habit.name, options, cancelButtonIndex: options.length - 1 },
      (index) => {
        if (index === 0) void undoLastLog(habit.id, date, viewerId);
        if (index === 1 && editable) router.push({ pathname: '/habit/[id]', params: { id: habit.id } });
      },
    );

  const amount =
    habit.kind === 'check'
      ? met
        ? t('habits.goalMet')
        : t('habits.notYet')
      : `${formatAmount(total, habit.unit)} / ${formatAmount(habit.target, habit.unit)}`;

  return (
    <TileFrame onPress={log} onLongPress={openMenu} haptic={met ? 'selection' : 'light'}>
      <Ring progress={progress} size={RING_SIZE} tint={ramp.base} track={ramp.soft}>
        <Icon
          name={met ? 'checkmark' : habit.symbol}
          size={22}
          tint={met ? ramp.base : ramp.text}
          weight="bold"
          effect={met ? 'pop' : 'bounce'}
          trigger={total}
        />
      </Ring>
      <Text variant="caption" numberOfLines={1}>
        {habit.name}
      </Text>
      <Text variant="caption" color="secondary" numberOfLines={1} style={{ fontSize: 11 }}>
        {amount}
      </Text>
      <StreakFlame streak={streak} />
      <FromLine habit={habit} />
    </TileFrame>
  );
}
