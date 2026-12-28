import { formatDate, planLabel } from '@/lib/api/format';
import type { AdminUser } from '@/lib/api/types';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { DeviceLabel } from '../DeviceLabel';
import { LastSeen } from '../LastSeen';
import { Cell, Table } from '../Table';

const planTone = (user: AdminUser) => (user.plan === 'free' ? 'neutral' : user.planSource === 'store' ? 'success' : 'accent');

export function UsersTable({ users, selected, onSelect }: { users: AdminUser[]; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <Table head={['Uživatel', 'Tarif', 'Telefon', 'Naposledy', 'Registrace']}>
      {users.map((user) => (
        <tr
          key={user.id}
          tabIndex={0}
          onClick={() => onSelect(user.id)}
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
              </span>
            </span>
          </Cell>
          <Cell>
            <span className="inline-flex gap-1.5">
              <Badge label={planLabel(user)} tone={planTone(user)} />
              {user.countedInStats ? null : <Badge label="Tester" tone="warning" />}
              {user.role === 'admin' ? <Badge label="Admin" tone="violet" /> : null}
            </span>
          </Cell>
          <Cell>
            <DeviceLabel device={user.device} />
          </Cell>
          <Cell muted>
            <LastSeen at={user.lastSeenAt} />
          </Cell>
          <Cell muted>{formatDate(user.createdAt)}</Cell>
        </tr>
      ))}
    </Table>
  );
}
