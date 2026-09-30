import type { HistoryState, ScheduleRule } from '@scheduler/core';
import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme, type Ramp } from '@/theme';
import { Column, Icon, Row, Section, Surface, Text } from '@/ui';
import { useRuleHistory } from './useRuleHistory';

const DOT = 16;

function Dot({ state, ramp }: { state: HistoryState; ramp: Ramp }) {
  const theme = useTheme();
  const look = {
    done: { backgroundColor: ramp.base, borderColor: ramp.base },
    skipped: { backgroundColor: theme.color.surfaceSunken, borderColor: theme.color.surfaceSunken },
    missed: { backgroundColor: 'transparent', borderColor: ramp.border },
  }[state];

  return (
    <View
      style={{
        width: DOT,
        height: DOT,
        borderRadius: DOT / 2,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
        ...look,
      }}
    >
      {state === 'done' ? <Icon name="checkmark" size={8} weight="bold" tint={ramp.onBase} /> : null}
      {state === 'skipped' ? (
        <View style={{ width: 6, height: 1.5, backgroundColor: theme.color.textTertiary }} />
      ) : null}
    </View>
  );
}

/** The last dozen times this came round, and how the run is going. */
export function RuleHistory({ rule, ramp }: { rule: ScheduleRule; ramp: Ramp }) {
  const theme = useTheme();
  const history = useRuleHistory(rule);
  if (!history) return null;

  const { entries, streak, doneRate } = history;
  const orange = theme.ramp('orange');

  return (
    <Section title={t('event.history')}>
      <Surface radius="lg" padded>
        {entries.length === 0 ? (
          <Text variant="callout" color="secondary">
            {t('event.historyEmpty')}
          </Text>
        ) : (
          <Column gap="md">
            <Row gap="sm" align="center" style={{ flexWrap: 'wrap' }}>
              {entries.map((entry) => (
                <Dot key={entry.date} state={entry.state} ramp={ramp} />
              ))}
            </Row>
            <Row gap="lg" align="center">
              {streak > 0 ? (
                <Row gap="xs" align="center">
                  <Icon name="flame.fill" size={14} tint={orange.base} effect="bounce" trigger={streak} />
                  <Text variant="callout" tint={orange.text}>
                    {t('event.streak', { count: streak })}
                  </Text>
                </Row>
              ) : null}
              {doneRate !== null ? (
                <Text variant="callout" color="secondary">
                  {t('event.doneRate', { percent: Math.round(doneRate * 100) })}
                </Text>
              ) : null}
            </Row>
          </Column>
        )}
      </Surface>
    </Section>
  );
}
