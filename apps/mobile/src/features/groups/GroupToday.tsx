import { expandDay, formatRange, todayIn, type Group } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useActivities, useProfiles, useScheduleSource, useSettings } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Avatar, Column, Icon, Pressable, Row, Section, Text } from '@/ui';

/** What the group has on today, each plan a tap away from its detail. */
export function GroupToday({ group }: { group: Group }) {
  const theme = useTheme();
  const router = useRouter();
  const { rules, overrides } = useScheduleSource();
  const { byId } = useActivities();
  const profiles = useProfiles();
  const { timeZone } = useSettings();
  const today = todayIn(timeZone);

  const plans = useMemo(
    () =>
      expandDay(
        rules.filter((rule) => rule.groupId === group.id),
        overrides,
        today,
      ).filter((occurrence) => occurrence.date === today),
    [rules, overrides, group.id, today],
  );

  return (
    <Section title={t('groups.todayTitle')}>
      <View style={{ borderRadius: theme.radius.lg, backgroundColor: theme.color.surface, overflow: 'hidden' }}>
        {plans.length === 0 ? (
          <Row gap="sm" align="center" style={{ padding: theme.spacing.lg }}>
            <Icon name="sun.max" size={16} tint={theme.color.textTertiary} />
            <Text variant="callout" color="secondary">
              {t('groups.todayEmpty')}
            </Text>
          </Row>
        ) : null}

        {plans.map((plan, index) => {
          const activity = byId.get(plan.activityId);
          const ramp = theme.ramp(activity?.color ?? 'graphite');
          return (
            <Pressable
              key={plan.key}
              onPress={() => router.push({ pathname: '/event/[id]', params: { id: plan.ruleId, date: plan.date } })}
              style={{
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderTopWidth: index === 0 ? 0 : 0.5,
                borderTopColor: theme.color.separator,
              }}
            >
              <Row gap="md" align="center">
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: theme.radius.sm,
                    backgroundColor: ramp.soft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon name={activity?.symbol ?? 'circle.fill'} size={15} tint={ramp.text} />
                </View>
                <Column gap="xs" style={{ flex: 1 }}>
                  <Text variant="headline" numberOfLines={1}>
                    {plan.title ?? activity?.name ?? t('today.untitled')}
                  </Text>
                  <Text variant="caption" color="secondary">
                    {formatRange(plan.startMinute, plan.startMinute + plan.durationMin)}
                  </Text>
                </Column>
                {plan.assigneeId ? (
                  <Avatar
                    initials={profiles.initialsOf(plan.assigneeId)}
                    imageUrl={profiles.byId.get(plan.assigneeId)?.avatarUrl}
                    size={26}
                  />
                ) : null}
              </Row>
            </Pressable>
          );
        })}
      </View>
    </Section>
  );
}
