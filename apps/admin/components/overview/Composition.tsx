import { ACCOUNT_LABEL, people, PLAN_LABEL, SIGN_IN_LABEL, SOURCE_TALLY_LABEL } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { modelLabel, systemLabel } from '@/lib/devices';
import { TabbedBreakdown } from '../TabbedBreakdown';

export function Composition({ stats }: { stats: Stats }) {
  const { users, plans, devices } = stats;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <TabbedBreakdown
        title="Telefony"
        icon="phone"
        tabs={[
          { key: 'model', label: 'Model', values: devices.models, labels: modelLabel },
          { key: 'system', label: 'Systém', values: devices.systems, labels: systemLabel },
        ]}
        note={
          devices.people
            ? `${people(devices.people)}, každý podle telefonu, na kterém byl naposledy. Model posílá appka od verze 1.0.4.`
            : 'Ukáže se, jakmile si lidé po nasazení otevřou appku.'
        }
      />
      <TabbedBreakdown
        title="Tarify"
        icon="wallet"
        tabs={[
          { key: 'source', label: 'Zdroj', values: plans.bySource, labels: SOURCE_TALLY_LABEL },
          { key: 'plan', label: 'Tarif', values: plans.byPlan, labels: PLAN_LABEL },
        ]}
        note="Jen aktivní Pro a Team."
      />
      <TabbedBreakdown
        title="Účty"
        icon="users"
        tabs={[
          { key: 'signIn', label: 'Přihlášení', values: users.signInMethods, labels: SIGN_IN_LABEL },
          { key: 'type', label: 'Typ', values: users.accountTypes, labels: ACCOUNT_LABEL },
        ]}
      />
    </div>
  );
}
