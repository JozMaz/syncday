import type { NowSnapshot } from '@scheduler/core';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Row, Text } from '@/ui';
import { NextUp } from './NextUp';

interface Props {
  snapshot: NowSnapshot;
  dayComplete: boolean;
}

export function NowIdle({ snapshot, dayComplete }: Props) {
  const theme = useTheme();

  if (dayComplete) {
    return (
      <Row gap="md" align="center">
        <Icon name="checkmark.seal.fill" size={34} tint={theme.color.accent} effect="bounce" />
        <Column gap="xs" style={{ flex: 1 }}>
          <Text variant="title">{t('today.allDoneTitle')}</Text>
          <Text variant="caption" color="secondary">
            {t('today.allDoneBody')}
          </Text>
        </Column>
      </Row>
    );
  }

  return (
    <Column gap="sm">
      <Text variant="caption" color="tertiary">
        {t('today.idle')}
      </Text>
      <Text variant="title">{t('today.idleTitle')}</Text>
      <NextUp snapshot={snapshot} />
    </Column>
  );
}
