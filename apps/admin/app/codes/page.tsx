'use client';

import Link from 'next/link';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { PageHeader, SectionTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { Cell, Table } from '@/components/Table';
import { DURATION_LABEL, formatDate, formatDateTime } from '@/lib/api/format';
import { usePromos } from '@/lib/api/queries';
import type { PromoDuration } from '@/lib/api/types';
import { userHref } from '@/lib/userHref';

const ASC_URL = 'https://appstoreconnect.apple.com/apps';

const STEPS = [
  <>
    Otevřete{' '}
    <a
      className="font-medium text-accent hover:underline dark:text-accent-dark"
      href={ASC_URL}
      target="_blank"
      rel="noreferrer"
    >
      App Store Connect
    </a>{' '}
    → Syncday → Subscriptions → vyberte předplatné → <b>Offer Codes</b>.
  </>,
  <>
    Zvolte typ: <b>Free</b> (zdarma na dobu), <b>Pay as you go</b> (sleva na několik období) nebo <b>Pay up front</b>.
  </>,
  <>
    Vlastní kód (např. <code className="rounded bg-zinc-100 px-1 dark:bg-white/10">LAUNCH50</code>) s limitem a
    expirací, nebo jednorázové kódy ke stažení jako CSV.
  </>,
  <>Uplatnění uvidíte v RevenueCatu a tady v přehledu jako „Zaplaceno“ nebo „Trial“.</>,
];

export default function CodesPage() {
  const { data, isLoading, error } = usePromos();

  return (
    <>
      <PageHeader title="Kódy a Pro zdarma" subtitle="Pro zdarma dáte konkrétnímu člověku v detailu v Uživatelích." />
      {data ? null : <QueryState loading={isLoading} error={error} rows={2} />}

      {data ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div>
            <h2 className="mb-3 text-[15px] font-semibold tracking-tight">Lidé s Pro zdarma</h2>
            {data.active.length === 0 ? (
              <Card>
                <p className="py-6 text-center text-sm text-zinc-400">Zatím nikdo</p>
              </Card>
            ) : (
              <Table head={['Uživatel', 'Platí do']}>
                {data.active.map((person) => (
                  <tr key={person.id}>
                    <Cell>
                      <Link href={userHref(person.id)} className="group flex items-center gap-3">
                        <Avatar id={person.id} name={person.name} email={person.email} size="sm" />
                        <span>
                          <span className="block font-medium group-hover:text-accent dark:group-hover:text-accent-dark">
                            {person.name ?? 'Bez jména'}
                          </span>
                          <span className="block text-xs text-zinc-500">{person.email ?? '—'}</span>
                        </span>
                      </Link>
                    </Cell>
                    <Cell>
                      {person.planExpiresAt ? formatDate(person.planExpiresAt) : <Badge label="Navždy" tone="violet" />}
                    </Cell>
                  </tr>
                ))}
              </Table>
            )}

            <SectionTitle>Historie</SectionTitle>
            {data.history.length === 0 ? (
              <Card>
                <p className="py-6 text-center text-sm text-zinc-400">Zatím nic</p>
              </Card>
            ) : (
              <Table head={['Kdy', 'Co', 'Komu', 'Kdo']}>
                {data.history.map((entry) => (
                  <tr key={`${entry.createdAt}-${entry.targetId}`}>
                    <Cell muted>{formatDateTime(entry.createdAt)}</Cell>
                    <Cell>
                      {entry.action === 'promo.grant' ? (
                        <Badge
                          label={`Pro zdarma · ${DURATION_LABEL[entry.details?.duration as PromoDuration] ?? ''}`}
                          tone="accent"
                        />
                      ) : (
                        <Badge label="Zrušeno" tone="danger" />
                      )}
                    </Cell>
                    <Cell>
                      {entry.targetId ? (
                        <Link href={userHref(entry.targetId)} className="hover:text-accent dark:hover:text-accent-dark">
                          {entry.targetEmail ?? 'Bez e-mailu'}
                        </Link>
                      ) : (
                        (entry.targetEmail ?? '—')
                      )}
                    </Cell>
                    <Cell muted>{entry.adminEmail ?? '—'}</Cell>
                  </tr>
                ))}
              </Table>
            )}
          </div>

          <Card title="Slevové kódy (Apple Offer Codes)" icon="ticket" className="text-sm leading-relaxed">
            <p className="mb-4 text-zinc-600 dark:text-zinc-300">
              Slevové kódy musí vydávat Apple, vlastní kódy v appce App Review nepovolí (pravidlo 3.1.1). Uživatel kód
              zadá v appce přes <b>Nastavení → Předplatné → Redeem a code</b> nebo v App Store.
            </p>
            <ol className="flex flex-col gap-3">
              {STEPS.map((step, index) => (
                <li key={index} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-accent to-violet-500 font-mono text-[11px] font-semibold text-white">
                    {index + 1}
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-300">{step}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      ) : null}
    </>
  );
}
