import { useRouter } from 'expo-router';
import { usePaywall } from '@/features/premium';
import { useGroups } from '@/hooks';
import { t } from '@/i18n';
import { Column, FormGroup, FormRow, ProBadge, Section } from '@/ui';
import { GroupRow } from './GroupRow';
import { PendingInvites } from './PendingInvites';
import { useGroupLimits } from './useGroupLimits';

export function GroupsSection() {
  const router = useRouter();
  const { groups } = useGroups();
  const { canCreate } = useGroupLimits();
  const openPaywall = usePaywall();

  return (
    <Column gap="xl">
      <PendingInvites />

      <Section
        title={t('groups.title')}
        footer={
          groups.length === 0 ? t('groups.emptyBody') : canCreate ? undefined : t('groups.limitReached')
        }
      >
        <FormGroup>
          {groups.map((summary) => (
            <GroupRow key={summary.group.id} summary={summary} />
          ))}
          <FormRow
            label={t('groups.create')}
            showChevron
            onPress={() => (canCreate ? router.push('/group/new') : openPaywall('largeGroups'))}
          >
            {canCreate ? null : <ProBadge />}
          </FormRow>
        </FormGroup>
      </Section>
    </Column>
  );
}
