'use client';

import { useStatsMutation } from '@/lib/api/queries';
import type { AdminUser } from '@/lib/api/types';
import { Button } from './Button';
import { Card } from './Card';

/** Testers and reviewers keep their accounts; only the overview's numbers leave them out. */
export function StatsControls({ user }: { user: AdminUser }) {
  const toggle = useStatsMutation(user.id);

  return (
    <Card title="Statistiky">
      <p className="mb-3 text-sm text-zinc-500">
        {user.countedInStats
          ? 'Počítá se do přehledu.'
          : 'Tester: účet funguje normálně, jen se nepočítá do přehledu.'}
      </p>
      <Button disabled={toggle.isPending} onClick={() => toggle.mutate(!user.countedInStats)}>
        {user.countedInStats ? 'Vyřadit ze statistik (tester)' : 'Počítat do statistik'}
      </Button>
      {toggle.error ? <p className="mt-2 text-sm text-red-600 dark:text-red-400">{toggle.error.message}</p> : null}
    </Card>
  );
}
