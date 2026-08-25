import { useRouter } from 'expo-router';
import { useGroups } from '@/hooks';
import { t } from '@/i18n';
import { Column, FormGroup, FormRow, Section } from '@/ui';
import { GroupRow } from './GroupRow';
import { PendingInvites } from './PendingInvites';

export function GroupsSection() {
  const router = useRouter();
  const { groups } = useGroups();

  return (
    <Column gap="xl">
      <PendingInvites />

      <Section
        title={t('groups.title')}
        footer={groups.length === 0 ? t('groups.emptyBody') : undefined}
      >
        <FormGroup>
          {groups.map((summary) => (
            <GroupRow key={summary.group.id} summary={summary} />
          ))}
          <FormRow
            label={t('groups.create')}
            showChevron
            onPress={() => router.push('/group/new')}
          />
        </FormGroup>
      </Section>
    </Column>
  );
}
