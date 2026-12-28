import { planLabel } from '@/lib/api/format';
import type { UserDetail } from '@/lib/api/types';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { Icon } from '../icons';
import { LastSeen } from '../LastSeen';

export function UserHeader({ user, onClose }: { user: UserDetail; onClose: () => void }) {
  return (
    <div className="relative overflow-hidden border-b border-zinc-200/70 px-6 pt-6 pb-5 dark:border-white/[0.06]">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-24 bg-linear-to-br from-accent/15 via-violet-500/10 to-transparent" />
      <button
        type="button"
        onClick={onClose}
        aria-label="Zavřít"
        className="absolute top-4 right-4 flex size-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-900/[0.06] hover:text-zinc-900 dark:hover:bg-white/[0.08] dark:hover:text-white"
      >
        <Icon name="close" />
      </button>
      <div className="relative flex items-center gap-4">
        <Avatar id={user.id} name={user.name} email={user.email} size="lg" />
        <div className="min-w-0">
          <div className="truncate text-lg font-semibold tracking-tight">{user.name ?? 'Bez jména'}</div>
          {user.email ? (
            <a href={`mailto:${encodeURIComponent(user.email)}`} className="block truncate text-sm text-zinc-500 hover:text-accent dark:text-zinc-400">
              {user.email}
            </a>
          ) : (
            <div className="text-sm text-zinc-400">—</div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
            <Badge label={planLabel(user)} tone={user.plan === 'free' ? 'neutral' : 'accent'} />
            {user.countedInStats ? null : <Badge label="Tester" tone="warning" />}
            {user.role === 'admin' ? <Badge label="Admin" tone="violet" /> : null}
            <span className="ml-1">
              <LastSeen at={user.lastSeenAt} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
