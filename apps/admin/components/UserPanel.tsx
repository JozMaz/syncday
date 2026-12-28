'use client';

import type { ReactNode } from 'react';
import { ACCOUNT_LABEL, DURATION_LABEL, formatDate, formatDateTime, formatExact, SIGN_IN_LABEL } from '@/lib/api/format';
import { useUser } from '@/lib/api/queries';
import type { PromoDuration, UserDetail } from '@/lib/api/types';
import { PromoControls } from './PromoControls';
import { QueryState } from './QueryState';
import { StatsControls } from './StatsControls';
import { CAPTION } from './surface';
import { DeviceList } from './users/DeviceList';
import { UserHeader } from './users/UserHeader';

const ACTION_LABEL: Record<string, string> = {
  'promo.grant': 'Pro zdarma',
  'promo.revoke': 'Pro zdarma zrušeno',
  'user.stats': 'Statistiky',
};

function historyText(entry: UserDetail['history'][number]) {
  const duration = entry.details?.duration ? ` · ${DURATION_LABEL[entry.details.duration as PromoDuration]}` : '';
  const stats = entry.action === 'user.stats' ? (entry.details?.counted ? ' · počítat' : ' · vyřadit') : '';
  return `${ACTION_LABEL[entry.action] ?? entry.action}${duration}${stats}`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="px-6 py-5">
      <h3 className="mb-3 text-[11px] font-semibold tracking-[0.1em] text-zinc-400 uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Line({ label, value, title }: { label: string; value: string | number; title?: string }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 text-sm">
      <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="text-right font-medium" title={title}>
        {value}
      </dd>
    </div>
  );
}

/** One person: who they are, what they use the app on, and free Pro. Never what they planned. */
export function UserPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: user, isLoading, error } = useUser(id);
  if (!user) {
    return (
      <div className="p-6">
        <QueryState loading={isLoading} error={error} rows={4} />
      </div>
    );
  }

  const { usage } = user;
  const numbers = [
    { label: 'Události', value: usage.events },
    { label: 'Návyky', value: usage.habits },
    { label: 'Skupiny', value: user.groups },
    { label: 'Focus', value: `${Math.round(usage.focusMinutes / 60)} h` },
  ];

  return (
    <div className="divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
      <UserHeader user={user} onClose={onClose} />

      <dl className="grid grid-cols-4 gap-px bg-zinc-200/60 dark:bg-white/[0.05]">
        {numbers.map((number) => (
          <div key={number.label} className="bg-zinc-50/95 px-4 py-3.5 text-center dark:bg-[#0b0c12]">
            <dd className="font-mono text-xl font-semibold tabular-nums">{number.value}</dd>
            <dt className={CAPTION}>{number.label}</dt>
          </div>
        ))}
      </dl>

      <Section title="Telefony">
        <DeviceList devices={user.devices} />
      </Section>

      <Section title="Účet">
        <dl>
          <Line label="Naposledy" value={formatExact(user.lastSeenAt) || 'nikdy'} />
          <Line label="Registrace" value={formatDate(user.createdAt)} />
          <Line label="Přihlášení" value={SIGN_IN_LABEL[user.signInMethod]} />
          <Line label="Typ účtu" value={user.accountType ? (ACCOUNT_LABEL[user.accountType as keyof typeof ACCOUNT_LABEL] ?? user.accountType) : '—'} />
          {user.planExpiresAt ? <Line label="Pro do" value={formatDate(user.planExpiresAt)} /> : null}
          <Line label="Vlastní skupiny" value={usage.ownedGroups} />
        </dl>
      </Section>

      <Section title="Pro zdarma">
        <PromoControls user={user} />
      </Section>

      <Section title="Statistiky">
        <StatsControls user={user} />
      </Section>

      {user.history.length > 0 ? (
        <Section title="Historie">
          <ol className="relative flex flex-col gap-3 border-l border-zinc-200 pl-4 dark:border-white/10">
            {user.history.map((entry) => (
              <li key={entry.createdAt} className="relative text-sm">
                <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-zinc-50 bg-accent dark:border-[#0b0c12]" />
                <div className="font-medium">{historyText(entry)}</div>
                <div className="text-xs text-zinc-400">{formatDateTime(entry.createdAt)}</div>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}
    </div>
  );
}
