import type { Group } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { Switch } from 'react-native';
import { useGroups } from '@/hooks';
import { t } from '@/i18n';
import { setShareBusy, updateGroup, useSyncState, useViewerId } from '@/sync';
import { FormGroup, FormRow, Icon, ProBadge, Section, TimeField } from '@/ui';

const DEFAULT_HOURS = { workFrom: 540, workTo: 1020 };

interface Props {
  group: Group;
  isOwner: boolean;
}

export function TeamSection({ group, isOwner }: Props) {
  const router = useRouter();
  const viewerId = useViewerId();
  const { members } = useGroups();
  const { runNow } = useSyncState();
  const me = members.find((m) => m.groupId === group.id && m.userId === viewerId);
  const pro = group.ownerPlan === 'pro';
  const hours = group.workFrom !== null && group.workTo !== null;

  const act = (action: () => Promise<unknown>) => void action().then(runNow);

  return (
    <Section title={t('team.title')} footer={t('team.shareBusyFooter')}>
      <FormGroup>
        <FormRow
          label={t('team.availability')}
          showChevron
          onPress={() => router.push({ pathname: '/team/[id]', params: { id: group.id } })}
        >
          {pro ? <Icon name="person.3.sequence.fill" size={15} effect="bounce" /> : <ProBadge />}
        </FormRow>
        <FormRow label={t('team.shareBusy')}>
          <Switch
            value={me?.shareBusy ?? false}
            onValueChange={(on) => act(() => setShareBusy(group.id, on))}
          />
        </FormRow>
        {isOwner ? (
          <FormRow label={t('team.workHours')}>
            <Switch
              value={hours}
              onValueChange={(on) =>
                act(() => updateGroup(group.id, on ? DEFAULT_HOURS : { workFrom: null, workTo: null }))
              }
            />
          </FormRow>
        ) : null}
        {isOwner && hours ? (
          <TimeField
            label={t('habits.from')}
            value={group.workFrom!}
            onChange={(workFrom) => act(() => updateGroup(group.id, { workFrom }))}
          />
        ) : null}
        {isOwner && hours ? (
          <TimeField
            label={t('habits.until')}
            value={group.workTo!}
            onChange={(workTo) => act(() => updateGroup(group.id, { workTo }))}
          />
        ) : null}
      </FormGroup>
    </Section>
  );
}
