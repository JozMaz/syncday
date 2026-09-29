import { formatRange, type GapSuggestion, type LocalDate } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { createRule } from '@/db';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';
import { Column, FormGroup, FormRow, FormScreen, Section, Text } from '@/ui';
import { SuggestionCard } from './SuggestionCard';
import { useGapSuggestions } from './useGapSuggestions';

type Params = { date: LocalDate; start: string; end: string; groupId?: string };

export function FillGapScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const gap = { startMinute: Number(params.start), endMinute: Number(params.end) };
  const { suggestions, byId } = useGapSuggestions(params.date, gap);

  const pick = async (suggestion: GapSuggestion) => {
    await createRule({
      activityId: suggestion.activityId,
      title: null,
      notes: null,
      startMinute: suggestion.startMinute,
      durationMin: suggestion.durationMin,
      freq: 'none',
      detailScope: 'series',
      interval: 1,
      byWeekday: null,
      byMonthDay: null,
      startDate: params.date,
      untilDate: null,
      priority: 'none',
      assigneeId: null,
      groupId: params.groupId ?? null,
    });
    router.back();
  };

  const custom = () =>
    router.replace({
      pathname: '/event/new',
      params: {
        date: params.date,
        startMinute: String(gap.startMinute),
        ...(params.groupId ? { groupId: params.groupId } : {}),
      },
    });

  return (
    <>
      <Stack.Screen
        options={{
          title: t('planning.fillTitle'),
          unstable_headerLeftItems: () => [
            headerButton({ label: t('common.close'), sf: 'xmark', onPress: () => router.back() }),
          ],
        }}
      />
      <FormScreen>
        <Text variant="callout" color="secondary">
          {t('planning.fillBody', { range: formatRange(gap.startMinute, gap.endMinute) })}
        </Text>

        <Column gap="sm">
          {suggestions.map((suggestion, index) => {
            const activity = byId.get(suggestion.activityId);
            return activity ? (
              <SuggestionCard
                key={suggestion.activityId}
                suggestion={suggestion}
                activity={activity}
                index={index}
                onPick={() => void pick(suggestion)}
              />
            ) : null;
          })}
        </Column>

        <Section>
          <FormGroup>
            <FormRow label={t('planning.somethingElse')} onPress={custom} showChevron />
          </FormGroup>
        </Section>
      </FormScreen>
    </>
  );
}
