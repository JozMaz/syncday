'use client';

import { useState } from 'react';
import { DURATION_LABEL } from '@/lib/api/format';
import { usePromoMutation } from '@/lib/api/queries';
import { PROMO_DURATIONS, type AdminUser, type PromoDuration } from '@/lib/api/types';
import { Button } from './Button';
import { Card } from './Card';
import { Select } from './Input';

/** Pro on the house for one person, through RevenueCat, so the app treats it like any other Pro. */
export function PromoControls({ user }: { user: AdminUser }) {
  const [duration, setDuration] = useState<PromoDuration>('monthly');
  const { grant, revoke } = usePromoMutation(user.id);
  const busy = grant.isPending || revoke.isPending;
  const error = grant.error ?? revoke.error;

  return (
    <Card title="Pro zdarma">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={duration} onChange={(event) => setDuration(event.target.value as PromoDuration)}>
          {PROMO_DURATIONS.map((value) => (
            <option key={value} value={value}>
              {DURATION_LABEL[value]}
            </option>
          ))}
        </Select>
        <Button variant="primary" disabled={busy} onClick={() => grant.mutate(duration)}>
          Dát Pro zdarma
        </Button>
        {user.plan === 'pro' && user.planSource === 'promo' ? (
          <Button variant="danger" disabled={busy} onClick={() => revoke.mutate()}>
            Zrušit
          </Button>
        ) : null}
      </div>
      {user.plan !== 'free' && user.planSource === 'store' ? (
        <p className="mt-2 text-sm text-zinc-500">Má zaplacené předplatné. Pro zdarma se k němu přičte a nic nezruší.</p>
      ) : null}
      {error ? <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error.message}</p> : null}
    </Card>
  );
}
