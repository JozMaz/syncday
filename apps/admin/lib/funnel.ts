import type { Stats } from './api/types';

export interface FunnelStep {
  label: string;
  value: number;
}

/** How far people get, from signing up to paying. */
export function funnelSteps({ users, usage, plans }: Stats): FunnelStep[] {
  return [
    { label: 'Registrovaní', value: users.total },
    { label: 'Hotový profil', value: users.onboarded },
    { label: 'Naplánovali událost', value: usage.peopleWithEvents },
    { label: 'Sledují návyk', value: usage.peopleWithHabits },
    { label: 'Aktivní za 30 dní', value: users.active.month },
    { label: 'Platí', value: plans.bySource.store ?? 0 },
  ];
}

/** The step where the largest share of the people before it is lost. */
export function steepestDrop(steps: FunnelStep[]): { from: string; to: string; share: number } | null {
  let worst: { from: string; to: string; share: number } | null = null;
  for (let index = 1; index < steps.length; index++) {
    const before = steps[index - 1]!;
    const after = steps[index]!;
    if (before.value < 3) continue;
    const share = Math.max(0, (before.value - after.value) / before.value);
    if (!worst || share > worst.share) worst = { from: before.label, to: after.label, share };
  }
  return worst && worst.share > 0 ? worst : null;
}
