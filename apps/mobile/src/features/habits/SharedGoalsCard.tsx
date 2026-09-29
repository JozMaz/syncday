import { formatAmount, type LocalDate } from '@scheduler/core';
import { ScrollView } from 'react-native';
import { useSharedGoals } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Appear, Column, GlassSurface, Icon, Row, Text } from '@/ui';
import { MemberRing } from './MemberRing';

/** For whoever set a family or team goal: how each person is getting on today. */
export function SharedGoalsCard({ today }: { today: LocalDate }) {
  const theme = useTheme();
  const goals = useSharedGoals(today);
  if (goals.length === 0) return null;

  return (
    <Appear>
      <GlassSurface padded radius="xl">
        <Column gap="md">
          <Text variant="caption" color="tertiary">
            {t('habits.familyTitle').toUpperCase()}
          </Text>
          {goals.map(({ habit, people }) => (
            <Column key={habit.id} gap="sm">
              <Row gap="sm" align="center">
                <Icon name={habit.symbol} size={14} tint={theme.ramp(habit.color).text} />
                <Text variant="headline" style={{ flex: 1 }}>
                  {habit.name}
                </Text>
                <Text variant="caption" color="secondary">
                  {formatAmount(habit.target, habit.unit)}
                </Text>
              </Row>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Row gap="sm">
                  {people.map((person) => (
                    <MemberRing key={person.userId} habit={habit} person={person} />
                  ))}
                </Row>
              </ScrollView>
            </Column>
          ))}
        </Column>
      </GlassSurface>
    </Appear>
  );
}
