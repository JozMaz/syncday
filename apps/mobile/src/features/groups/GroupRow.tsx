import { describeAccess } from '@scheduler/core';
import { useRouter } from 'expo-router';
import type { GroupSummary } from '@/hooks';
import { t } from '@/i18n';
import { FormRow } from '@/ui';

interface Props {
  summary: GroupSummary;
}

const plural = (count: number) =>
  count === 1 ? t('groups.oneMember') : t('groups.manyMembers', { count: String(count) });

export function GroupRow({ summary }: Props) {
  const router = useRouter();
  const access = describeAccess(summary.access);

  return (
    <FormRow
      label={summary.group.name}
      detail={access.canManage ? t('groups.youOwn') : plural(summary.memberCount)}
      showChevron
      onPress={() => router.push({ pathname: '/group/[id]', params: { id: summary.group.id } })}
    />
  );
}
