import type { LocalDate } from '@scheduler/core';
import { PremiumGate } from '@/features/premium';
import { useHabitDay } from '@/hooks';
import { t } from '@/i18n';
import { Column, Section } from '@/ui';
import { CompletionCard } from './CompletionCard';
import { DayBars } from './DayBars';
import type { PeriodRange } from './period';
import { StreakHistory } from './StreakHistory';
import { usePeriodReview } from './usePeriodReview';

export function ReviewSection({ range, today }: { range: PeriodRange; today: LocalDate }) {
  const review = usePeriodReview(range, today);
  const habits = useHabitDay(today);

  return (
    <PremiumGate feature="advancedInsights" label={t('insights.review')}>
      <Column gap="xl">
        <Section title={t('insights.review')} footer={t('insights.reviewFooter')}>
          <CompletionCard review={review} />
          {range.days > 1 ? <DayBars days={review.days} /> : null}
        </Section>
        {habits.length > 0 ? (
          <Section title={t('insights.habits')}>
            <StreakHistory days={habits} today={today} />
          </Section>
        ) : null}
      </Column>
    </PremiumGate>
  );
}
