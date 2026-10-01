import { describeAccess, groupColour } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { GroupSummary } from '@/hooks';
import { t } from '@/i18n';
import { useTheme, withAlpha } from '@/theme';
import { Column, Icon, Pressable, ProBadge, Row, Text } from '@/ui';
import { AvatarStack } from './AvatarStack';

interface Props {
  summary: GroupSummary;
  memberIds: string[];
  plansToday: number;
}

const WATERMARK = 96;

const people = (count: number) =>
  count === 1 ? t('groups.oneMember') : t('groups.manyMembers', { count: String(count) });

function todayLabel(plans: number) {
  if (plans === 0) return t('groups.nothingToday');
  return plans === 1 ? t('groups.planToday') : t('groups.plansToday', { count: plans });
}

/**
 * A group as a small card in its own colour: the name on a filled band with
 * its initial large behind it, then the people in it and what they have today.
 */
export function GroupCard({ summary, memberIds, plansToday }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const { group } = summary;
  const ramp = theme.ramp(groupColour(group));
  const owns = describeAccess(summary.access).canManage;
  const initial = group.name.trim().charAt(0).toUpperCase() || '·';

  return (
    <Pressable
      scaleOnPress
      dimOnPress={false}
      onPress={() => router.push({ pathname: '/group/[id]', params: { id: group.id } })}
      accessibilityRole="button"
      accessibilityLabel={group.name}
      style={{ borderRadius: theme.radius.lg, backgroundColor: theme.color.surface, overflow: 'hidden' }}
    >
      <View style={{ backgroundColor: ramp.base, padding: theme.spacing.lg, overflow: 'hidden' }}>
        <Text
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 8,
            top: -WATERMARK * 0.28,
            fontSize: WATERMARK,
            lineHeight: WATERMARK * 1.1,
            fontWeight: '800',
            color: withAlpha(ramp.onBase, 0.16),
          }}
        >
          {initial}
        </Text>

        <Row gap="sm" align="center">
          <Column gap="xs" style={{ flex: 1 }}>
            <Row gap="sm" align="center">
              <Text variant="title" tint={ramp.onBase} numberOfLines={1} style={{ flexShrink: 1 }}>
                {group.name}
              </Text>
              {group.ownerPlan === 'pro' ? <ProBadge /> : null}
            </Row>
            <Text variant="callout" tint={withAlpha(ramp.onBase, 0.85)} numberOfLines={1}>
              {owns ? `${people(summary.memberCount)} · ${t('groups.youOwn')}` : people(summary.memberCount)}
            </Text>
          </Column>
          <Icon name="chevron.right" size={14} weight="semibold" tint={withAlpha(ramp.onBase, 0.8)} />
        </Row>
      </View>

      <Row
        gap="sm"
        align="center"
        justify="space-between"
        style={{ paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md }}
      >
        <AvatarStack userIds={memberIds} />
        <Row gap="xs" align="center">
          <Icon name="calendar" size={13} tint={plansToday > 0 ? ramp.text : theme.color.textTertiary} />
          <Text variant="caption" tint={plansToday > 0 ? ramp.text : theme.color.textTertiary}>
            {todayLabel(plansToday)}
          </Text>
        </Row>
      </Row>
    </Pressable>
  );
}
