import type { SyncOutcome } from '@/sync';
import { t } from '@/i18n';
import { FormRow } from '@/ui';

interface Props {
  outcome: SyncOutcome | null;
  running: boolean;
  onRetry: () => void;
}

function describe(outcome: SyncOutcome | null, running: boolean): string {
  if (running) return t('account.syncRunning');
  if (!outcome) return t('account.syncIdle');

  switch (outcome.status) {
    case 'ok':
      // A refused change reverts on the next pull, so saying nothing would look
      // like the edit simply did not take.
      return outcome.rejected > 0
        ? t('account.syncRejected', { rejected: outcome.rejected })
        : t('account.syncOk', { pushed: outcome.pushed, pulled: outcome.pulled });
    case 'skipped':
      return t('account.syncIdle');
    case 'failed':
      return outcome.reason === 'offline' ? t('account.syncOffline') : outcome.message;
  }
}

export function SyncStatusRow({ outcome, running, onRetry }: Props) {
  const failed = outcome?.status === 'failed';

  return (
    <FormRow
      label={t('account.sync')}
      detail={describe(outcome, running)}
      onPress={failed ? onRetry : undefined}
      showChevron={failed}
    />
  );
}
