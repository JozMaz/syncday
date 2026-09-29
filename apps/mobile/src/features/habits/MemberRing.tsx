import { formatAmount, type Habit, type MemberProgress } from '@scheduler/core';
import { useProfiles } from '@/hooks';
import { useTheme } from '@/theme';
import { Avatar, Column, Ring, Text } from '@/ui';

export function MemberRing({ habit, person }: { habit: Habit; person: MemberProgress }) {
  const theme = useTheme();
  const profiles = useProfiles();
  const ramp = theme.ramp(habit.color);
  const colour = theme.ramp(profiles.colourOf(person.userId));

  return (
    <Column gap="xs" align="center" style={{ width: 64 }}>
      <Ring progress={person.progress} size={52} thickness={4} tint={ramp.base} track={ramp.soft}>
        <Avatar
          initials={profiles.initialsOf(person.userId)}
          imageUrl={profiles.byId.get(person.userId)?.avatarUrl}
          size={38}
          tint={colour.soft}
          textColor={colour.text}
        />
      </Ring>
      <Text variant="caption" numberOfLines={1} style={{ fontSize: 11 }}>
        {profiles.nameOf(person.userId)}
      </Text>
      <Text variant="caption" color="secondary" numberOfLines={1} style={{ fontSize: 10 }}>
        {formatAmount(person.total, habit.unit)}
      </Text>
    </Column>
  );
}
