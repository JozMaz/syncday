import { addDays, todayIn, type LocalDate } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { usePaywall } from '@/features/premium';
import { useGroups, useSettings } from '@/hooks';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';
import { Column, FilledButton, FormScreen, Section, Surface, Text } from '@/ui';
import { FindTime } from './FindTime';
import { HourRuler } from './HourRuler';
import { MemberTimeline, NAME_WIDTH } from './MemberTimeline';
import { useAvailability } from './useAvailability';

const DAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });

export function AvailabilityScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { timeZone } = useSettings();
  const { byId } = useGroups();
  const openPaywall = usePaywall();
  const [date, setDate] = useState<LocalDate>(() => todayIn(timeZone));
  const { members, loading, locked, error } = useAvailability(id, date);

  return (
    <>
      <Stack.Screen
        options={{
          title: byId.get(id)?.group.name ?? t('team.title'),
          unstable_headerLeftItems: () => [
            headerButton({ label: t('common.close'), sf: 'xmark', onPress: () => router.back() }),
          ],
          unstable_headerRightItems: () => [
            headerButton({ label: 'Previous day', sf: 'chevron.left', standalone: false, onPress: () => setDate((d) => addDays(d, -1)) }),
            headerButton({ label: 'Next day', sf: 'chevron.right', standalone: false, onPress: () => setDate((d) => addDays(d, 1)) }),
          ],
        }}
      />
      <FormScreen>
        {locked ? (
          <Column gap="md">
            <Text variant="body" color="secondary">
              {t('team.locked')}
            </Text>
            <FilledButton label={t('premium.upgrade')} onPress={() => openPaywall('largeGroups')} />
          </Column>
        ) : (
          <>
            <Section title={DAY.format(new Date(`${date}T00:00:00Z`))} footer={t('team.legend')}>
              <Surface radius="lg" style={{ padding: 12, gap: 10 }}>
                <HourRuler inset={NAME_WIDTH} />
                {loading ? <ActivityIndicator /> : null}
                {members.map((member) => (
                  <MemberTimeline key={member.userId} member={member} groupId={id} />
                ))}
              </Surface>
            </Section>
            {error ? (
              <Text variant="caption" color="danger">
                {error}
              </Text>
            ) : null}
            {!loading && members.length > 0 ? (
              <FindTime key={`${date}:${members.length}`} groupId={id} date={date} members={members} />
            ) : null}
          </>
        )}
      </FormScreen>
    </>
  );
}
