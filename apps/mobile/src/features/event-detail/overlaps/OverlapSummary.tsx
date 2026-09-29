import { formatDuration, mergeSpans } from '@scheduler/core';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Text } from '@/ui';
import type { EventOverlaps } from './useEventOverlaps';

/** How much of the event is shared, in one line above the day view. */
export function OverlapSummary({ overlaps }: { overlaps: EventOverlaps }) {
  const theme = useTheme();
  const { segment } = overlaps.self;
  const total = segment.endMinute - segment.startMinute;
  const clashing = mergeSpans(overlaps.entries.map((entry) => entry.window)).reduce(
    (sum, span) => sum + span.endMinute - span.startMinute,
    0,
  );

  if (clashing >= total) {
    return (
      <Text variant="callout" tint={theme.color.danger}>
        {t('overlap.shareWhole')}
      </Text>
    );
  }

  return (
    <Text variant="callout" color="secondary">
      <Text variant="callout" tint={theme.color.danger}>
        {formatDuration(clashing)}
      </Text>
      {t('overlap.share', { total: formatDuration(total) })}
    </Text>
  );
}
