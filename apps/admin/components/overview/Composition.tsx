import { ACCOUNT_LABEL, PLAN_LABEL, PLATFORM_LABEL, SIGN_IN_LABEL, SOURCE_LABEL } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { Breakdown } from '../Breakdown';

export function Composition({ stats }: { stats: Stats }) {
  const { users, plans } = stats;

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(230px,100%),1fr))] gap-3">
      <Breakdown title="Pro a Team podle zdroje" values={plans.bySource} labels={SOURCE_LABEL} />
      <Breakdown title="Tarif" values={plans.byPlan} labels={PLAN_LABEL} />
      <Breakdown title="Typ účtu" values={users.accountTypes} labels={ACCOUNT_LABEL} />
      <Breakdown title="Přihlášení" values={users.signInMethods} labels={SIGN_IN_LABEL} />
      <Breakdown title="Platforma" values={users.platforms} labels={PLATFORM_LABEL} />
    </div>
  );
}
