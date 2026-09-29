import type { Habit } from '@scheduler/core';
import { useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useViewerId } from '@/sync';
import { useTheme } from '@/theme';
import { Avatar, Row, Text } from '@/ui';

/** Credits a goal someone else set for you, e.g. "from Mum". */
export function FromLine({ habit }: { habit: Habit }) {
  const theme = useTheme();
  const viewerId = useViewerId();
  const profiles = useProfiles();
  if (!habit.groupId || !habit.authorId || habit.authorId === viewerId) return null;
  const colour = theme.ramp(profiles.colourOf(habit.authorId));

  return (
    <Row gap="xs" align="center">
      <Avatar
        initials={profiles.initialsOf(habit.authorId)}
        imageUrl={profiles.byId.get(habit.authorId)?.avatarUrl}
        size={12}
        tint={colour.soft}
        textColor={colour.text}
      />
      <Text variant="caption" color="tertiary" numberOfLines={1} style={{ fontSize: 10 }}>
        {t('habits.fromPerson', { name: profiles.nameOf(habit.authorId) })}
      </Text>
    </Row>
  );
}
