'use client';

import { Card } from '@/components/Card';
import { PageTitle, SectionTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { Cell, Table } from '@/components/Table';
import { DURATION_LABEL, formatDate, formatDateTime } from '@/lib/api/format';
import { usePromos } from '@/lib/api/queries';
import type { PromoDuration } from '@/lib/api/types';

const ASC_URL = 'https://appstoreconnect.apple.com/apps';

export default function CodesPage() {
  const { data, isLoading, error } = usePromos();

  return (
    <>
      <PageTitle>Kódy a Pro zdarma</PageTitle>

      <SectionTitle>Lidé s Pro zdarma</SectionTitle>
      <p className="mb-3 text-sm text-zinc-500">Pro zdarma dáš konkrétnímu člověku v záložce Uživatelé.</p>
      <QueryState loading={isLoading} error={error} />
      {data ? (
        <Table head={['Jméno', 'E-mail', 'Platí do']}>
          {data.active.length === 0 ? (
            <tr>
              <Cell muted>Zatím nikdo</Cell>
            </tr>
          ) : null}
          {data.active.map((person) => (
            <tr key={person.id}>
              <Cell>{person.name ?? '—'}</Cell>
              <Cell muted>{person.email ?? '—'}</Cell>
              <Cell>{person.planExpiresAt ? formatDate(person.planExpiresAt) : 'Navždy'}</Cell>
            </tr>
          ))}
        </Table>
      ) : null}

      <SectionTitle>Slevové kódy (Apple Offer Codes)</SectionTitle>
      <Card className="text-sm leading-relaxed">
        <p className="mb-3">
          Slevové kódy musí vydávat Apple, vlastní kódy v appce App Review nepovolí (pravidlo 3.1.1). Uživatel kód zadá
          v appce přes <b>Nastavení → Předplatné → Redeem a code</b> nebo v App Store.
        </p>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>
            Otevři{' '}
            <a className="text-accent dark:text-accent-dark" href={ASC_URL} target="_blank" rel="noreferrer">
              App Store Connect
            </a>{' '}
            → Dayo → Subscriptions → vyber předplatné → <b>Offer Codes</b>.
          </li>
          <li>
            Zvol typ: <b>Free</b> (zdarma na dobu), <b>Pay as you go</b> (sleva na několik období) nebo{' '}
            <b>Pay up front</b>.
          </li>
          <li>
            Vlastní kód (např. <code>LAUNCH50</code>) s limitem a expirací, nebo jednorázové kódy ke stažení jako CSV.
          </li>
          <li>Uplatnění uvidíš v RevenueCat a tady v přehledu jako „Zaplaceno“ nebo „Trial“.</li>
        </ol>
        <p className="mt-3 text-zinc-500">Android: promo kódy v Google Play Console → Monetize → Promo codes.</p>
      </Card>

      <SectionTitle>Historie</SectionTitle>
      {data ? (
        <Table head={['Kdy', 'Co', 'Komu', 'Kdo']}>
          {data.history.map((entry) => (
            <tr key={`${entry.createdAt}-${entry.targetId}`}>
              <Cell muted>{formatDateTime(entry.createdAt)}</Cell>
              <Cell>
                {entry.action === 'promo.grant'
                  ? `Pro zdarma · ${DURATION_LABEL[entry.details?.duration as PromoDuration] ?? ''}`
                  : 'Pro zdarma zrušeno'}
              </Cell>
              <Cell>{entry.targetEmail ?? '—'}</Cell>
              <Cell muted>{entry.adminEmail ?? '—'}</Cell>
            </tr>
          ))}
        </Table>
      ) : null}
    </>
  );
}
