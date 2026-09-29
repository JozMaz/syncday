import type { LocalDate } from '@scheduler/core';
import { kv } from '@/storage/kv';
import { useState } from 'react';
import { useEntitlement } from '@/entitlements';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Appear, Column, GlassSurface, Icon, Pressable, Row, Text } from '@/ui';
import { carryOver } from './carryOver';
import { useUnfinishedYesterday } from './useUnfinished';

const DISMISSED_KEY = 'rollover.dismissed';

interface Props {
  today: LocalDate;
  timeZone: string;
}

export function RolloverBanner({ today, timeZone }: Props) {
  const theme = useTheme();
  const { can } = useEntitlement();
  const { yesterday, items } = useUnfinishedYesterday(today);
  const [dismissed, setDismissed] = useState(() => kv.get(DISMISSED_KEY));
  const [busy, setBusy] = useState(false);

  if (!can('smartPlanning') || items.length === 0 || dismissed === yesterday) return null;

  const dismiss = () => {
    kv.set(DISMISSED_KEY, yesterday);
    setDismissed(yesterday);
  };

  const move = async () => {
    setBusy(true);
    await carryOver(yesterday, today, timeZone);
    setBusy(false);
  };

  return (
    <Appear>
      <GlassSurface padded radius="xl">
        <Column gap="md">
          <Row gap="sm" align="center">
            <Icon name="arrow.uturn.forward.circle.fill" size={20} tint={theme.color.accent} effect="bounce" />
            <Text variant="headline" style={{ flex: 1 }}>
              {t('planning.rolloverTitle', { count: items.length })}
            </Text>
          </Row>
          <Text variant="caption" color="secondary">
            {t('planning.rolloverBody')}
          </Text>
          <Row gap="md">
            <Pressable
              haptic="medium"
              scaleOnPress
              disabled={busy}
              onPress={() => void move()}
              style={{
                borderRadius: theme.radius.pill,
                paddingHorizontal: 14,
                paddingVertical: 8,
                backgroundColor: theme.color.accent,
              }}
            >
              <Text variant="callout" tint={theme.color.onAccent}>
                {t('planning.rolloverMove')}
              </Text>
            </Pressable>
            <Pressable haptic="selection" onPress={dismiss} style={{ justifyContent: 'center' }}>
              <Text variant="callout" color="secondary">
                {t('planning.dismiss')}
              </Text>
            </Pressable>
          </Row>
        </Column>
      </GlassSurface>
    </Appear>
  );
}
