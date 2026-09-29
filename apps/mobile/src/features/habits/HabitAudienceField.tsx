import type { HabitAudience } from '@scheduler/core';
import { ScrollView } from 'react-native';
import { useGroups, useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Avatar, Column, Icon, Pressable, Row, Section, Text } from '@/ui';
import { GroupDot } from '@/features/groups';

interface Props {
  value: HabitAudience;
  onChange: (audience: HabitAudience) => void;
}

function Choice({
  selected,
  onPress,
  children,
}: {
  selected: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      haptic="selection"
      scaleOnPress
      dimOnPress={false}
      style={{
        borderRadius: theme.radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 7,
        backgroundColor: selected ? theme.color.accentSoft : theme.color.surface,
        borderWidth: 1,
        borderColor: selected ? theme.color.accent : theme.color.separator,
      }}
    >
      <Row gap="xs" align="center">
        {children}
      </Row>
    </Pressable>
  );
}

/**
 * Who a goal is for: just me, everyone in a group (each on their own), or one
 * person in it. Only groups the viewer may add to are offered.
 */
export function HabitAudienceField({ value, onChange }: Props) {
  const theme = useTheme();
  const { writable, members } = useGroups();
  const profiles = useProfiles();
  if (writable.length === 0) return null;

  const same = (groupId: string | null, assigneeId: string | null) =>
    value.groupId === groupId && value.assigneeId === assigneeId;

  return (
    <Section title={t('habits.forWhom')} footer={t('habits.forWhomFooter')}>
      <Column gap="md">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Row gap="sm">
            <Choice selected={same(null, null)} onPress={() => onChange({ groupId: null, assigneeId: null })}>
              <Icon name="person.fill" size={12} tint={theme.color.text} />
              <Text variant="callout">{t('habits.justMe')}</Text>
            </Choice>
            {writable.map(({ group }) => (
              <Choice
                key={group.id}
                selected={same(group.id, null)}
                onPress={() => onChange({ groupId: group.id, assigneeId: null })}
              >
                <GroupDot groupId={group.id} />
                <Text variant="callout">{t('habits.everyoneIn', { group: group.name })}</Text>
              </Choice>
            ))}
          </Row>
        </ScrollView>

        {value.groupId ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Row gap="sm">
              {members
                .filter((member) => member.groupId === value.groupId)
                .map((member) => (
                  <Choice
                    key={member.userId}
                    selected={same(value.groupId, member.userId)}
                    onPress={() => onChange({ groupId: value.groupId, assigneeId: member.userId })}
                  >
                    <Avatar
                      initials={profiles.initialsOf(member.userId)}
                      imageUrl={profiles.byId.get(member.userId)?.avatarUrl}
                      size={18}
                      tint={theme.ramp(profiles.colourOf(member.userId)).soft}
                      textColor={theme.ramp(profiles.colourOf(member.userId)).text}
                    />
                    <Text variant="callout">{profiles.nameOf(member.userId)}</Text>
                  </Choice>
                ))}
            </Row>
          </ScrollView>
        ) : null}
      </Column>
    </Section>
  );
}
