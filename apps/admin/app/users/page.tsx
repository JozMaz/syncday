'use client';

import { useDeferredValue, useState } from 'react';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { PageTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { Cell, Table } from '@/components/Table';
import { UserPanel } from '@/components/UserPanel';
import { formatDate, planLabel, relative, SIGN_IN_LABEL } from '@/lib/api/format';
import { useUsers } from '@/lib/api/queries';

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim());
  const [selected, setSelected] = useState<string | null>(null);
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useUsers(query);
  const users = data?.pages.flatMap((page) => page.users) ?? [];

  return (
    <>
      <PageTitle>Uživatelé</PageTitle>
      <Input
        className="mb-3.5 w-full max-w-md"
        placeholder="Hledat e-mail, jméno nebo ID"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <div className={selected ? 'grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]' : ''}>
        <div>
          <QueryState loading={isLoading} error={error} />
          <Table head={['Jméno', 'E-mail', 'Plán', 'Přihlášení', 'Registrace', 'Naposledy']}>
            {users.map((user) => (
              <tr
                key={user.id}
                onClick={() => setSelected(user.id === selected ? null : user.id)}
                className={`cursor-pointer ${
                  user.id === selected ? 'bg-blue-50 dark:bg-blue-950/50' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                }`}
              >
                <Cell>{user.name ?? <span className="text-zinc-400">—</span>}</Cell>
                <Cell muted>{user.email ?? '—'}</Cell>
                <Cell>
                  <span className="inline-flex gap-1.5">
                    <Badge label={planLabel(user)} tone={user.plan === 'free' ? 'neutral' : 'accent'} />
                    {user.countedInStats ? null : <Badge label="Tester" />}
                  </span>
                </Cell>
                <Cell muted>{SIGN_IN_LABEL[user.signInMethod]}</Cell>
                <Cell muted>{formatDate(user.createdAt)}</Cell>
                <Cell muted>{relative(user.lastSeenAt)}</Cell>
              </tr>
            ))}
          </Table>
          {hasNextPage ? (
            <Button className="mt-3" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
              Načíst další
            </Button>
          ) : null}
        </div>

        {selected ? <UserPanel id={selected} /> : null}
      </div>
    </>
  );
}
