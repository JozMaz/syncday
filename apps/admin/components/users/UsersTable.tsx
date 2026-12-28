import { formatDate, planLabel } from '@/lib/api/format';
import type { AdminUser } from '@/lib/api/types';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { DeviceLabel } from '../DeviceLabel';
import { LastSeen } from '../LastSeen';
import { Cell, Table } from '../Table';

const HEAD = [
  'Uživatel',
  { label: 'Tarif', className: 'hidden lg:table-cell' },
  { label: 'Telefon', className: 'hidden xl:table-cell' },
  { label: 'Naposledy', className: 'hidden md:table-cell' },
  { label: 'Registrace', className: 'hidden xl:table-cell' },
];

const planTone = (user: AdminUser) => (user.plan === 'free' ? 'neutral' : user.planSource === 'store' ? 'success' : 'accent');

interface Props {
  users: AdminUser[];
  selected: string | null;
  onSelect: (id: string) => void;
  /** A pointer resting on a row is a hint the person is about to be opened. */
  onHover?: (id: string) => void;
}

export function UsersTable({ users, selected, onSelect, onHover }: Props) {
  return (
    <Table head={HEAD}>
      {users.map((user) => (
        <tr
          key={user.id}
          tabIndex={0}
          onClick={() => onSelect(user.id)}
          onPointerEnter={() => onHover?.(user.id)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelect(user.id);
            }
          }}
          className={`cursor-pointer outline-none transition-colors focus-visible:bg-accent/[0.06] ${
            user.id === selected ? 'bg-accent/[0.07] dark:bg-accent-dark/10' : 'hover:bg-zinc-900/[0.025] dark:hover:bg-white/[0.03]'
          }`}
        >
          <Cell>
            <span className="flex items-center gap-3">
              <Avatar id={user.id} name={user.name} email={user.email} />
              <span className="min-w-0">
                <span className="block max-w-[16rem] truncate font-medium">{user.name ?? 'Bez jména'}</span>
                <span className="block max-w-[16rem] truncate text-xs text-zinc-500 dark:text-zinc-400">{user.email ?? '—'}</span>
                <span className="mt-1.5 flex items-center gap-2.5 text-xs text-zinc-500 lg:hidden dark:text-zinc-400">
                  <Badge label={planLabel(user)} tone={planTone(user)} />
                  <span className="md:hidden">
                    <LastSeen at={user.lastSeenAt} />
                  </span>
                </span>
              </span>
            </span>
          </Cell>
          <Cell className="hidden lg:table-cell">
            <span className="inline-flex gap-1.5">
              <Badge label={planLabel(user)} tone={planTone(user)} />
              {user.countedInStats ? null : <Badge label="Tester" tone="warning" />}
              {user.role === 'admin' ? <Badge label="Admin" tone="violet" /> : null}
            </span>
          </Cell>
          <Cell className="hidden xl:table-cell">
            <DeviceLabel device={user.device} />
          </Cell>
          <Cell muted className="hidden md:table-cell">
            <LastSeen at={user.lastSeenAt} />
          </Cell>
          <Cell muted className="hidden xl:table-cell">
            {formatDate(user.createdAt)}
          </Cell>
        </tr>
      ))}
    </Table>
  );
}
