import { groupColour, type Group } from '@scheduler/core';
import { View } from 'react-native';
import { useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useTheme, withAlpha } from '@/theme';
import { Avatar, Column, ProBadge, Row, Text } from '@/ui';

interface Props {
  group: Group;
  memberIds: string[];
}

const WATERMARK = 170;
const FACE = 34;
const FACES = 6;

/** The group in its own colour, large: its name, who runs it and everyone's face. */
export function GroupHero({ group, memberIds }: Props) {
  const theme = useTheme();
  const profiles = useProfiles();
  const ramp = theme.ramp(groupColour(group));
  const shown = memberIds.slice(0, FACES);
  const rest = memberIds.length - shown.length;
  const people =
    memberIds.length === 1 ? t('groups.oneMember') : t('groups.manyMembers', { count: String(memberIds.length) });

  return (
    <View
      style={{
        borderRadius: theme.radius.xl,
        backgroundColor: ramp.base,
        padding: theme.spacing.xl,
        overflow: 'hidden',
      }}
    >
      <Text
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -6,
          top: -WATERMARK * 0.3,
          fontSize: WATERMARK,
          lineHeight: WATERMARK * 1.1,
          fontWeight: '800',
          color: withAlpha(ramp.onBase, 0.14),
        }}
      >
        {group.name.trim().charAt(0).toUpperCase() || '·'}
      </Text>

      <Column gap="lg">
        <Column gap="xs">
          <Row gap="sm" align="center">
            <Text variant="caption" tint={withAlpha(ramp.onBase, 0.8)}>
              {t('groups.heroLabel').toUpperCase()}
            </Text>
            {group.ownerPlan === 'pro' ? <ProBadge /> : null}
          </Row>
          <Text variant="display" tint={ramp.onBase} numberOfLines={2}>
            {group.name}
          </Text>
          <Text variant="callout" tint={withAlpha(ramp.onBase, 0.85)}>
            {`${people} · ${t('groups.runBy', { name: profiles.nameOf(group.ownerId) })}`}
          </Text>
        </Column>

        <Row align="center">
          {shown.map((userId, index) => {
            const face = theme.ramp(profiles.colourOf(userId));
            return (
              <View
                key={userId}
                style={{
                  marginLeft: index === 0 ? 0 : -10,
                  borderRadius: FACE,
                  borderWidth: 2.5,
                  borderColor: ramp.base,
                }}
              >
                <Avatar
                  initials={profiles.initialsOf(userId)}
                  imageUrl={profiles.byId.get(userId)?.avatarUrl}
                  size={FACE}
                  tint={face.soft}
                  textColor={face.text}
                />
              </View>
            );
          })}
          {rest > 0 ? (
            <Text variant="callout" tint={ramp.onBase} style={{ marginLeft: 8 }}>
              +{rest}
            </Text>
          ) : null}
        </Row>
      </Column>
    </View>
  );
}
