import { ScrollView } from 'react-native';
import { useGroups, useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Avatar, Icon, Pressable, Row, Section, Text } from '@/ui';

interface Props {
  groupId: string | null;
  value: string | null;
  onChange: (assigneeId: string | null) => void;
}

function Pill({ selected, onPress, children }: { selected: boolean; onPress: () => void; children: React.ReactNode }) {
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

/** Only for a group event: everyone, or the one person it is for. */
export function AssigneeField({ groupId, value, onChange }: Props) {
  const theme = useTheme();
  const { members } = useGroups();
  const profiles = useProfiles();
  if (!groupId) return null;

  return (
    <Section title={t('event.assignee')} footer={t('event.assigneeFooter')}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Row gap="sm">
          <Pill selected={value === null} onPress={() => onChange(null)}>
            <Icon name="person.3.fill" size={12} tint={theme.color.text} />
            <Text variant="callout">{t('event.everyone')}</Text>
          </Pill>
          {members
            .filter((member) => member.groupId === groupId)
            .map((member) => {
              const colour = theme.ramp(profiles.colourOf(member.userId));
              return (
                <Pill
                  key={member.userId}
                  selected={value === member.userId}
                  onPress={() => onChange(member.userId)}
                >
                  <Avatar
                    initials={profiles.initialsOf(member.userId)}
                    imageUrl={profiles.byId.get(member.userId)?.avatarUrl}
                    size={18}
                    tint={colour.soft}
                    textColor={colour.text}
                  />
                  <Text variant="callout">{profiles.nameOf(member.userId)}</Text>
                </Pill>
              );
            })}
        </Row>
      </ScrollView>
    </Section>
  );
}
