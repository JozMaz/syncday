'use client';

import { DURATION_LABEL, formatDate, formatDateTime, planLabel, relative, SIGN_IN_LABEL } from '@/lib/api/format';
import { useUser } from '@/lib/api/queries';
import type { PromoDuration } from '@/lib/api/types';
import { Card } from './Card';
import { PromoControls } from './PromoControls';
import { QueryState } from './QueryState';
import { StatsControls } from './StatsControls';

const ACTION_LABEL: Record<string, string> = {
  'promo.grant': 'Pro zdarma',
  'promo.revoke': 'Pro zdarma zrušeno',
  'user.stats': 'Statistiky',
};

function Line({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-zinc-500 dark:text-zinc-400">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

/** One person: who they are, how they use the app, and free Pro. Never what they planned. */
export function UserPanel({ id }: { id: string }) {
  const { data: user, isLoading, error } = useUser(id);
  if (!user) return <QueryState loading={isLoading} error={error} />;

  return (
    <div className="flex flex-col gap-3.5 lg:sticky lg:top-5">
      <Card>
        <div className="text-[17px] font-bold">{user.name ?? 'Bez jména'}</div>
        <div className="mb-3 text-sm text-zinc-500">{user.email ?? '—'}</div>
        <div className="flex flex-col gap-1.5">
          <Line label="Plán" value={planLabel(user)} />
          {user.planExpiresAt ? <Line label="Pro do" value={formatDate(user.planExpiresAt)} /> : null}
          <Line label="Přihlášení" value={SIGN_IN_LABEL[user.signInMethod]} />
          <Line label="Typ účtu" value={user.accountType ?? '—'} />
          <Line label="Registrace" value={formatDate(user.createdAt)} />
          <Line label="Naposledy" value={relative(user.lastSeenAt)} />
          <Line label="Zařízení" value={user.usage.platforms.join(', ') || '—'} />
          <Line label="Eventy" value={user.usage.events} />
          <Line label="Habity" value={user.usage.habits} />
          <Line label="Skupiny (vlastní)" value={`${user.groups} (${user.usage.ownedGroups})`} />
          <Line label="Focus" value={`${Math.round(user.usage.focusMinutes / 60)} h`} />
        </div>
      </Card>

      <PromoControls user={user} />
      <StatsControls user={user} />

      {user.history.length > 0 ? (
        <Card title="Historie">
          <div className="flex flex-col gap-1.5">
            {user.history.map((entry) => (
              <Line
                key={entry.createdAt}
                label={formatDateTime(entry.createdAt)}
                value={`${ACTION_LABEL[entry.action] ?? entry.action}${
                  entry.details?.duration ? ` · ${DURATION_LABEL[entry.details.duration as PromoDuration]}` : ''
                }${entry.action === 'user.stats' ? (entry.details?.counted ? ' · počítat' : ' · vyřadit') : ''}`}
              />
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
