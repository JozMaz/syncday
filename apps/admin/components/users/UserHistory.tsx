import { DURATION_LABEL, formatDateTime } from '@/lib/api/format';
import type { PromoDuration, UserDetail } from '@/lib/api/types';

const ACTION_LABEL: Record<string, string> = {
  'promo.grant': 'Pro zdarma uděleno',
  'promo.revoke': 'Pro zdarma zrušeno',
  'user.stats': 'Statistiky',
};

function historyText(entry: UserDetail['history'][number]) {
  const duration = entry.details?.duration ? ` · ${DURATION_LABEL[entry.details.duration as PromoDuration]}` : '';
  const stats = entry.action === 'user.stats' ? (entry.details?.counted ? ': počítat' : ': nepočítat') : '';
  return `${ACTION_LABEL[entry.action] ?? entry.action}${stats}${duration}`;
}

/** What admins changed on this account, the newest first. */
export function UserHistory({ history }: { history: UserDetail['history'] }) {
  return (
    <ol className="relative flex flex-col gap-3.5 pl-5 before:absolute before:top-1.5 before:bottom-1.5 before:left-[5px] before:w-px before:bg-zinc-200 dark:before:bg-white/10">
      {history.map((entry, index) => (
        <li key={`${entry.createdAt}-${index}`} className="relative text-sm">
          <span className="absolute top-1.5 -left-5 size-[11px] rounded-full border-2 border-zinc-50 bg-linear-to-br from-accent to-violet-500 dark:border-[#11131a]" />
          <div className="font-medium">{historyText(entry)}</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{formatDateTime(entry.createdAt)}</div>
        </li>
      ))}
    </ol>
  );
}
