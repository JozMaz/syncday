import { useGroups } from '@/hooks';
import { t } from '@/i18n';
import { Column, Section } from '@/ui';
import { GroupCard } from './GroupCard';
import { PendingInvites } from './PendingInvites';
import { StartGroupTiles } from './StartGroupTiles';
import { useGroupLimits } from './useGroupLimits';
import { useGroupsToday } from './useGroupsToday';

export function GroupsSection() {
  const { groups, members } = useGroups();
  const { canCreate } = useGroupLimits();
  const today = useGroupsToday();

  return (
    <Column gap="xl">
      <PendingInvites />

      {groups.length > 0 ? (
        <Section title={t('groups.title')}>
          <Column gap="sm">
            {groups.map((summary) => (
              <GroupCard
                key={summary.group.id}
                summary={summary}
                memberIds={members.filter((m) => m.groupId === summary.group.id).map((m) => m.userId)}
                plansToday={today.get(summary.group.id) ?? 0}
              />
            ))}
          </Column>
        </Section>
      ) : null}

      <Section
        title={groups.length > 0 ? t('groups.startAnother') : t('groups.title')}
        footer={
          groups.length === 0 ? t('groups.emptyBody') : canCreate ? undefined : t('groups.limitReached')
        }
      >
        <StartGroupTiles canCreate={canCreate} />
      </Section>
    </Column>
  );
}
