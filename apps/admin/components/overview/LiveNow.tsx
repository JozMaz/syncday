'use client';

import Link from 'next/link';
import { userHref } from '@/lib/userHref';
import { isOnline } from '@/lib/api/format';
import { useRecentUsers } from '@/lib/api/queries';
import { useNow } from '@/lib/hooks/useNow';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { Card } from '../Card';
import { DeviceLabel } from '../DeviceLabel';
import { Icon } from '../icons';
import { LastSeen } from '../LastSeen';
import { Skeleton } from '../QueryState';

const SHOWN = 7;

/** Who used the app last, refreshed every half a minute. */
export function LiveNow({ className = '' }: { className?: string }) {
  const { data, isLoading } = useRecentUsers();
  const now = useNow();
  const users = data?.users.slice(0, SHOWN) ?? [];
  const online = data?.users.filter((user) => isOnline(user.lastSeenAt, now)).length ?? 0;

  return (
    <Card
      title="Naposledy v appce"
      icon="clock"
      className={className}
      action={online ? <Badge tone="success" label={`${online} teď`} /> : undefined}
    >
      {isLoading ? (
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-11" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <p className="py-6 text-center text-sm text-zinc-400">Zatím nikdo</p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {users.map((user) => (
            <li key={user.id}>
              <Link
                href={userHref(user.id, 'seen')}
                className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-zinc-900/[0.04] dark:hover:bg-white/[0.04]"
              >
                <Avatar id={user.id} name={user.name} email={user.email} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{user.name ?? user.email ?? 'Bez jména'}</span>
                  <span className="block truncate text-xs">
                    <DeviceLabel device={user.device} />
                  </span>
                </span>
                <span className="shrink-0 text-xs text-zinc-500">
                  <LastSeen at={user.lastSeenAt} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/users?sort=seen"
        className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:gap-2.5 dark:text-accent-dark"
        style={{ transition: 'gap 0.2s' }}
      >
        Všichni podle aktivity <Icon name="arrow" className="size-3.5" />
      </Link>
    </Card>
  );
}
