import { formatDuration, type PeriodReview } from '@scheduler/core';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Ring, Row, Surface, Text } from '@/ui';

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });

export function CompletionCard({ review }: { review: PeriodReview }) {
  const theme = useTheme();
  const percent = review.rate === null ? null : Math.round(review.rate * 100);

  return (
    <Surface radius="lg" style={{ padding: theme.spacing.lg }}>
      <Row gap="lg" align="center">
        <Ring progress={review.rate ?? 0} size={92} thickness={10} tint={theme.color.accent}>
          <Text variant="title">{percent === null ? '–' : `${percent}%`}</Text>
        </Ring>
        <Column gap="sm" style={{ flex: 1 }}>
          <Text variant="headline">
            {t('insights.doneOf', { done: review.total.done, total: review.total.total })}
          </Text>
          {review.bestDay ? (
            <Row gap="xs" align="center">
              <Icon name="trophy.fill" size={12} tint={theme.ramp('amber').base} effect="bounce" />
              <Text variant="caption" color="secondary">
                {t('insights.bestDay', {
                  day: WEEKDAY.format(new Date(`${review.bestDay.date}T00:00:00Z`)),
                })}
              </Text>
            </Row>
          ) : null}
          {review.focusMinutes > 0 ? (
            <Row gap="xs" align="center">
              <Icon name="timer" size={12} tint={theme.ramp('coral').base} />
              <Text variant="caption" color="secondary">
                {t('insights.focused', { duration: formatDuration(review.focusMinutes) })}
              </Text>
            </Row>
          ) : null}
        </Column>
      </Row>
    </Surface>
  );
}
