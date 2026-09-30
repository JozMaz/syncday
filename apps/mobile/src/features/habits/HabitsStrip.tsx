import type { LocalDate } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useEntitlement } from '@/entitlements';
import { usePaywall } from '@/features/premium';
import { useGroups, useHabitDay } from '@/hooks';
import { useTheme } from '@/theme';
import { Appear, Row } from '@/ui';
import { AddHabitTile } from './AddHabitTile';
import { HabitTile } from './HabitTile';
import { WaterTeaser } from './WaterTeaser';

interface Props {
  today: LocalDate;
  timeZone: string;
}

/**
 * Daily goals under the now card. After a subscription lapses the habits
 * stay and still log; only adding new ones and the reminders are locked.
 */
export function HabitsStrip({ today, timeZone }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { can } = useEntitlement();
  const openPaywall = usePaywall();
  const days = useHabitDay(today).filter((day) => day.due);
  const { writable } = useGroups();
  // A Pro group lets its editors set shared goals even on a free account.
  const allowed = can('habits') || writable.some(({ group }) => group.ownerPlan === 'pro');

  const add = () => (allowed ? router.push('/habit/new') : openPaywall('habits'));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -theme.spacing.lg }}
      contentContainerStyle={{ paddingHorizontal: theme.spacing.lg }}
    >
      <Row gap="xs">
        {days.map((day, index) => (
          <Appear key={day.habit.id} index={index}>
            <HabitTile day={day} date={today} timeZone={timeZone} />
          </Appear>
        ))}
        {!allowed && days.length === 0 ? <WaterTeaser onPress={add} /> : null}
        <AddHabitTile onPress={add} locked={!allowed} />
      </Row>
    </ScrollView>
  );
}
