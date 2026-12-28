'use client';

import { useState } from 'react';
import { DURATION_LABEL } from '@/lib/api/format';
import { usePromoMutation } from '@/lib/api/queries';
import { PROMO_DURATIONS, type AdminUser, type PromoDuration } from '@/lib/api/types';
import { Button } from './Button';
import { Icon } from './icons';
import { Select } from './Select';

const OPTIONS = PROMO_DURATIONS.map((value) => ({ value, label: DURATION_LABEL[value] }));

/** Pro on the house for one person, through RevenueCat, so the app treats it like any other Pro. */
export function PromoControls({ user }: { user: AdminUser }) {
  const [duration, setDuration] = useState<PromoDuration>('monthly');
  const { grant, revoke } = usePromoMutation(user.id);
  const busy = grant.isPending || revoke.isPending;
  const error = grant.error ?? revoke.error;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Select label="Na jak dlouho" value={duration} options={OPTIONS} onChange={setDuration} className="w-40" />
        <Button variant="primary" disabled={busy} onClick={() => grant.mutate(duration)}>
          <Icon name="gift" />
          {grant.isPending ? 'Dávám…' : 'Dát Pro zdarma'}
        </Button>
        {user.plan === 'pro' && user.planSource === 'promo' ? (
          <Button variant="danger" disabled={busy} onClick={() => revoke.mutate()}>
            Zrušit
          </Button>
        ) : null}
      </div>
      {user.plan !== 'free' && user.planSource === 'store' ? (
        <p className="mt-2.5 text-sm text-zinc-500">Má zaplacené předplatné. Pro zdarma se k němu přičte a nic nezruší.</p>
      ) : null}
      {grant.isSuccess ? <p className="mt-2.5 text-sm text-emerald-600 dark:text-emerald-400">Hotovo, Pro je aktivní.</p> : null}
      {error ? <p className="mt-2.5 text-sm text-rose-600 dark:text-rose-400">{error.message}</p> : null}
    </div>
  );
}
