import type { LocalDate } from '@scheduler/core';
import { useRsvpLookup } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Row, Text } from '@/ui';

/** "5 going" on the card, once anyone has answered. */
export function RsvpTag({ ruleId, date }: { ruleId: string; date: LocalDate }) {
  const theme = useTheme();
  const going = useRsvpLookup()(ruleId, date).summary.going.length;
  if (going === 0) return null;
  const tint = theme.ramp('green').text;

  return (
    <Row gap="xs" align="center">
      <Icon name="checkmark.circle.fill" size={10} tint={tint} />
      <Text variant="caption" tint={tint} style={{ fontSize: 11 }}>
        {t('rsvp.goingCount', { count: going })}
      </Text>
    </Row>
  );
}
