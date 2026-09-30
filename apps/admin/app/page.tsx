'use client';

import { Breakdown } from '@/components/Breakdown';
import { PageTitle, SectionTitle } from '@/components/PageTitle';
import { QueryState } from '@/components/QueryState';
import { SignupChart } from '@/components/SignupChart';
import { StatTile, TileGrid } from '@/components/StatTile';
import { SIGN_IN_LABEL, SOURCE_LABEL } from '@/lib/api/format';
import { useStats } from '@/lib/api/queries';

const ACCOUNT_LABEL = { personal: 'Osobní', family: 'Rodina', business: 'Tým', group: 'Skupina', unknown: 'Nevybráno' };
const PLATFORM_LABEL = { ios: 'iOS', android: 'Android' };

export default function OverviewPage() {
  const { data, isLoading, error } = useStats();

  return (
    <>
      <PageTitle>Přehled</PageTitle>
      <QueryState loading={isLoading} error={error} />
      {data ? (
        <>
          <TileGrid>
            <StatTile label="Uživatelé celkem" value={data.users.total} hint={`+${data.users.newLast30Days} za 30 dní`} />
            <StatTile label="Aktivní dnes" value={data.users.active.day} />
            <StatTile label="Aktivní za týden" value={data.users.active.week} />
            <StatTile label="Aktivní za měsíc" value={data.users.active.month} />
            <StatTile
              label="Pro"
              value={data.pro.total}
              hint={data.users.total ? `${Math.round((data.pro.total / data.users.total) * 100)} % uživatelů` : undefined}
            />
          </TileGrid>

          {data.revenue ? (
            <>
              <SectionTitle>Příjmy (RevenueCat)</SectionTitle>
              <TileGrid>
                {data.revenue.map((metric) => (
                  <StatTile
                    key={metric.id}
                    label={metric.name}
                    value={metric.unit === '$' ? `$${metric.value.toLocaleString('cs-CZ')}` : metric.value}
                  />
                ))}
              </TileGrid>
            </>
          ) : null}

          <SectionTitle>Růst</SectionTitle>
          <SignupChart days={data.users.signups} span={30} />

          <SectionTitle>Složení</SectionTitle>
          <TileGrid>
            <Breakdown title="Pro podle zdroje" values={data.pro.bySource} labels={SOURCE_LABEL} />
            <Breakdown title="Typ účtu" values={data.users.accountTypes} labels={ACCOUNT_LABEL} />
            <Breakdown title="Přihlášení" values={data.users.signInMethods} labels={SIGN_IN_LABEL} />
            <Breakdown title="Platforma" values={data.users.platforms} labels={PLATFORM_LABEL} />
          </TileGrid>

          <SectionTitle>Používání</SectionTitle>
          <TileGrid>
            <StatTile label="Skupiny" value={data.usage.groups} />
            <StatTile label="Habity" value={data.usage.habits} hint={`${data.usage.peopleWithHabits} lidí`} />
            <StatTile label="Focus za 30 dní" value={`${Math.round(data.usage.focusMinutesLast30Days / 60)} h`} />
          </TileGrid>
        </>
      ) : null}
    </>
  );
}
