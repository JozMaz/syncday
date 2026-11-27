import { AGAINST, IN_RANGE } from '@/lib/api/format';
import type { Stats } from '@/lib/api/types';
import { StatTile, TileGrid } from '../StatTile';

const PERCENT = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 });

const testersNote = (count: number) => (count === 0 ? '' : count === 1 ? ' · bez 1 testera' : ` · bez ${count} testerů`);

export function Headline({ stats }: { stats: Stats }) {
  const { users, plans, range } = stats;
  const paid = plans.bySource.store ?? 0;
  const share = (part: number) => (users.total ? `${PERCENT.format((part / users.total) * 100)} %` : '0 %');

  return (
    <TileGrid>
      <StatTile
        label="Uživatelé celkem"
        value={users.total}
        hint={`${users.onboarded} s hotovým profilem${testersNote(users.testers)}`}
      />
      <StatTile
        label={`Registrace ${IN_RANGE[range.days]}`}
        value={users.signups.current}
        change={{ ...users.signups, against: AGAINST[range.days] }}
      />
      <StatTile label="Aktivní dnes" value={users.active.day} hint={`${share(users.active.day)} uživatelů`} />
      <StatTile label="Aktivní za 7 dní" value={users.active.week} hint={`${share(users.active.week)} uživatelů`} />
      <StatTile label="Aktivní za 30 dní" value={users.active.month} hint={`${share(users.active.month)} uživatelů`} />
      <StatTile
        label="Platící"
        value={paid}
        hint={`Pro ${plans.paidByPlan.pro ?? 0} · Team ${plans.paidByPlan.team ?? 0}`}
      />
      <StatTile label="Konverze na placené" value={share(paid)} hint="Platící ze všech uživatelů" />
      <StatTile label="Na zkoušku" value={plans.bySource.trial ?? 0} hint="7denní zkušební Pro" />
      <StatTile label="Pro zdarma" value={plans.bySource.promo ?? 0} hint="Dané z adminu" />
    </TileGrid>
  );
}
