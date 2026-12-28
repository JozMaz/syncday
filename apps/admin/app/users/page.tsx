'use client';

import { useCallback, useDeferredValue, useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Drawer } from '@/components/Drawer';
import { SearchInput } from '@/components/Input';
import { PageHeader } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { Segmented } from '@/components/Segmented';
import { UserPanel } from '@/components/UserPanel';
import { UsersTable } from '@/components/users/UsersTable';
import { useUsers } from '@/lib/api/queries';
import { USER_SORTS, type UserSort } from '@/lib/api/types';

const SORTS: { value: UserSort; label: string }[] = [
  { value: 'joined', label: 'Nově registrovaní' },
  { value: 'seen', label: 'Naposledy aktivní' },
];

/** A link from the overview can ask for an order and a person: `?sort=seen&user=…`. */
function linkedState(): { sort: UserSort | null; user: string | null } {
  const params = new URLSearchParams(window.location.search);
  const sort = params.get('sort');
  return { sort: USER_SORTS.find((value) => value === sort) ?? null, user: params.get('user') };
}

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<UserSort>('joined');
  const query = useDeferredValue(search.trim());
  const [selected, setSelected] = useState<string | null>(null);
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, isPlaceholderData } = useUsers(query, sort);
  const users = data?.pages.flatMap((page) => page.users) ?? [];
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    const linked = linkedState();
    if (linked.sort) setSort(linked.sort);
    if (linked.user) setSelected(linked.user);
  }, []);

  return (
    <>
      <PageHeader
        title="Uživatelé"
        subtitle="Kliknutím na řádek otevřete detail. Zelená tečka znamená, že je člověk zrovna v appce."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput
          className="w-full max-w-sm"
          placeholder="Hledat e-mail, jméno nebo ID"
          aria-label="Hledat uživatele"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Segmented label="Řazení" options={SORTS} value={sort} onChange={setSort} />
        {data ? (
          <span className="ml-auto text-sm text-zinc-400">
            {users.length}
            {hasNextPage ? '+' : ''} {query ? 'nalezených' : 'zobrazených'}
          </span>
        ) : null}
      </div>

      {data ? null : <QueryState loading={isLoading} error={error} rows={6} />}
      {data ? (
        <div className={`transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}>
          {users.length === 0 ? (
            <p className="py-16 text-center text-sm text-zinc-400">Nikoho takového nenacházím.</p>
          ) : (
            <UsersTable users={users} selected={selected} onSelect={setSelected} />
          )}
          {hasNextPage ? (
            <div className="mt-4 flex justify-center">
              <Button disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
                {isFetchingNextPage ? 'Načítám…' : 'Načíst další'}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      <Drawer open={selected !== null} onClose={close} label="Detail uživatele">
        {selected ? <UserPanel id={selected} onClose={close} /> : null}
      </Drawer>
    </>
  );
}
