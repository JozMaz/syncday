'use client';

import { useCallback, useDeferredValue, useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { SearchInput } from '@/components/Input';
import { PageHeader } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import { UserSheet } from '@/components/users/UserSheet';
import { UsersTable } from '@/components/users/UsersTable';
import { usePrefetchUser, useUsers } from '@/lib/api/queries';
import { USER_SORTS, type UserSort } from '@/lib/api/types';

const SORTS: { value: UserSort; label: string }[] = [
  { value: 'joined', label: 'Nově registrovaní' },
  { value: 'seen', label: 'Naposledy aktivní' },
];

/** The order and the open person live in the address too: `?sort=seen&user=…`, so a reload or a link keeps them. */
function linkedState(): { sort: UserSort | null; user: string | null } {
  const params = new URLSearchParams(window.location.search);
  const sort = params.get('sort');
  return { sort: USER_SORTS.find((value) => value === sort) ?? null, user: params.get('user') };
}

function writeLink(sort: UserSort, user: string | null) {
  const params = new URLSearchParams();
  if (sort !== 'joined') params.set('sort', sort);
  if (user) params.set('user', user);
  const next = `${window.location.pathname}${params.size > 0 ? `?${params}` : ''}`;
  if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, '', next);
}

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<UserSort>('joined');
  const [selected, setSelected] = useState<string | null>(null);
  const [linked, setLinked] = useState(false);
  const query = useDeferredValue(search.trim());
  const { data, isLoading, error, fetchNextPage, hasNextPage, isFetchingNextPage, isPlaceholderData } = useUsers(query, sort);
  const users = data?.pages.flatMap((page) => page.users) ?? [];
  const prefetch = usePrefetchUser();

  const index = selected ? users.findIndex((user) => user.id === selected) : -1;
  const previous = index > 0 ? users[index - 1] : undefined;
  const next = index >= 0 ? users[index + 1] : undefined;
  const close = useCallback(() => setSelected(null), []);
  const goPrevious = useCallback(() => previous && setSelected(previous.id), [previous]);
  const goNext = useCallback(() => next && setSelected(next.id), [next]);

  useEffect(() => {
    const link = linkedState();
    if (link.sort) setSort(link.sort);
    if (link.user) setSelected(link.user);
    setLinked(true);
  }, []);

  useEffect(() => {
    if (linked) writeLink(sort, selected);
  }, [linked, sort, selected]);

  useEffect(() => {
    if (previous) prefetch(previous.id);
    if (next) prefetch(next.id);
  }, [previous, next, prefetch]);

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
            <UsersTable users={users} selected={selected} onSelect={setSelected} onHover={prefetch} />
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

      <Sheet open={selected !== null} onClose={close} label="Detail uživatele">
        {selected ? (
          <UserSheet
            id={selected}
            preview={index >= 0 ? users[index] : undefined}
            position={index >= 0 ? `${index + 1} z ${users.length}${hasNextPage ? '+' : ''}` : undefined}
            onPrev={previous ? goPrevious : undefined}
            onNext={next ? goNext : undefined}
            onClose={close}
          />
        ) : null}
      </Sheet>
    </>
  );
}
