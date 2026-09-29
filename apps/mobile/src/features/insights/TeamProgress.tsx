import type { LocalDate } from '@scheduler/core';
import { useEffect, useState } from 'react';
import { useGroups, useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { fetchTeamProgress, type MemberProgressCounts } from '@/sync';
import { useTheme } from '@/theme';
import { Avatar, Column, FormGroup, ProgressBar, Row, Section, Text } from '@/ui';

function GroupProgress({ groupId, name, from, to }: { groupId: string; name: string; from: LocalDate; to: LocalDate }) {
  const theme = useTheme();
  const profiles = useProfiles();
  const [members, setMembers] = useState<MemberProgressCounts[]>([]);

  useEffect(() => {
    fetchTeamProgress(groupId, from, to)
      .then((result) => setMembers(result.members))
      .catch(() => setMembers([]));
  }, [groupId, from, to]);

  if (members.length === 0) return null;

  return (
    <Section title={`${t('team.progress')} · ${name}`} footer={t('team.progressFooter')}>
      <FormGroup>
        {members.map((member) => {
          const colour = theme.ramp(profiles.colourOf(member.userId));
          return (
            <Row key={member.userId} gap="md" align="center" style={{ padding: theme.spacing.md }}>
              <Avatar
                initials={profiles.initialsOf(member.userId)}
                imageUrl={profiles.byId.get(member.userId)?.avatarUrl}
                size={28}
                tint={colour.soft}
                textColor={colour.text}
              />
              <Column gap="xs" style={{ flex: 1 }}>
                <Row justify="space-between">
                  <Text variant="callout">{profiles.nameOf(member.userId)}</Text>
                  <Text variant="caption" color="secondary">
                    {`${member.done} / ${member.planned}`}
                  </Text>
                </Row>
                <ProgressBar value={member.planned ? member.done / member.planned : 0} tint={colour.base} />
              </Column>
            </Row>
          );
        })}
      </FormGroup>
    </Section>
  );
}

/** For owners and editors of Pro groups: who got through what the group planned. */
export function TeamProgress({ from, to }: { from: LocalDate; to: LocalDate }) {
  const { groups } = useGroups();
  const led = groups.filter(({ group, access }) => access.role !== 'member' && group.ownerPlan === 'pro');

  return (
    <>
      {led.map(({ group }) => (
        <GroupProgress key={group.id} groupId={group.id} name={group.name} from={from} to={to} />
      ))}
    </>
  );
}
