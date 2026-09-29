import { RSVP_ANSWERS, type LocalDate } from '@scheduler/core';
import { answerEvent } from '@/db';
import { LockedRow } from '@/features/premium';
import { useGroups, useProfiles, useRsvpLookup } from '@/hooks';
import { t } from '@/i18n';
import { useViewerId } from '@/sync';
import { useTheme } from '@/theme';
import { Avatar, Column, Row, Section, Surface, Text } from '@/ui';
import { RsvpButton } from './RsvpButton';

interface Props {
  ruleId: string;
  date: LocalDate;
  groupId: string | null;
}

/** Going, maybe or not: your own answer and everyone else's, for a group event. */
export function RsvpSection({ ruleId, date, groupId }: Props) {
  const theme = useTheme();
  const viewerId = useViewerId();
  const profiles = useProfiles();
  const { byId } = useGroups();
  const lookup = useRsvpLookup();
  if (!groupId) return null;

  if (byId.get(groupId)?.group.ownerPlan !== 'pro') {
    return (
      <Section title={t('rsvp.title')}>
        <LockedRow feature="largeGroups" label={t('rsvp.locked')} />
      </Section>
    );
  }

  const { summary, mine } = lookup(ruleId, date);

  return (
    <Section title={t('rsvp.title')}>
      <Column gap="md">
        <Row gap="sm">
          {RSVP_ANSWERS.map((answer) => (
            <RsvpButton
              key={answer}
              answer={answer}
              selected={mine === answer}
              count={summary[answer].length}
              onPress={() => void answerEvent(ruleId, date, groupId, answer, viewerId)}
            />
          ))}
        </Row>
        {summary.going.length + summary.maybe.length > 0 ? (
          <Surface radius="lg" style={{ padding: theme.spacing.md, gap: theme.spacing.sm }}>
            {(['going', 'maybe'] as const).map((answer) =>
              summary[answer].length === 0 ? null : (
                <Row key={answer} gap="sm" align="center" wrap>
                  <Text variant="caption" color="secondary" style={{ width: 52 }}>
                    {t(`rsvp.${answer}`)}
                  </Text>
                  {summary[answer].map((userId) => {
                    const colour = theme.ramp(profiles.colourOf(userId));
                    return (
                      <Avatar
                        key={userId}
                        initials={profiles.initialsOf(userId)}
                        imageUrl={profiles.byId.get(userId)?.avatarUrl}
                        size={26}
                        tint={colour.soft}
                        textColor={colour.text}
                      />
                    );
                  })}
                </Row>
              ),
            )}
          </Surface>
        ) : null}
      </Column>
    </Section>
  );
}
