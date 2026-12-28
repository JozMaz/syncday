'use client';

import { useStatsMutation } from '@/lib/api/queries';
import type { AdminUser } from '@/lib/api/types';
import { Switch } from './Switch';

/** Testers and reviewers keep their accounts; only the overview's numbers leave them out. */
export function StatsControls({ user }: { user: AdminUser }) {
  const toggle = useStatsMutation(user.id);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm">
          <div className="font-medium">Počítat do přehledu</div>
          <div className="text-zinc-500">
            {user.countedInStats ? 'Je ve všech číslech.' : 'Tester: účet funguje normálně, jen se nepočítá.'}
          </div>
        </div>
        <Switch
          label="Počítat do přehledu"
          checked={user.countedInStats}
          disabled={toggle.isPending}
          onChange={(counted) => toggle.mutate(counted)}
        />
      </div>
      {toggle.error ? <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{toggle.error.message}</p> : null}
    </div>
  );
}
