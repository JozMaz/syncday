import { ACCOUNT_PROFILES } from '@scheduler/core';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { TYPE_COPY } from '@/features/onboarding/accountTypeCopy';
import { useProfiles } from '@/hooks';
import { t } from '@/i18n';
import { useViewerId } from '@/sync';
import { glow, useTheme } from '@/theme';
import { Avatar, Column, Icon, LAYOUT, Row, Text } from '@/ui';
import type { GroupKind } from './groupKinds';

interface Props {
  kind: GroupKind;
  name: string;
  emails: string[];
}

/** The group as it will look, filling in while the form is being completed. */
export function GroupPreviewCard({ kind, name, emails }: Props) {
  const theme = useTheme();
  const viewerId = useViewerId();
  const profiles = useProfiles();
  const profile = ACCOUNT_PROFILES[kind];
  const ramp = theme.ramp(profile.color);
  const me = theme.ramp(profiles.colourOf(viewerId));

  return (
    <Animated.View
      layout={LAYOUT}
      style={{
        borderRadius: theme.radius.xl,
        padding: theme.spacing.xl,
        backgroundColor: ramp.soft,
        borderWidth: 1,
        borderColor: ramp.border,
        ...glow({ color: ramp.base, opacity: 0.25, radius: 18, offsetY: 8 }),
      }}
    >
      <Column gap="lg" align="center">
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: ramp.base,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={profile.symbol} size={32} tint={ramp.onBase} effect="pop" trigger={kind} />
        </View>
        <Column gap="xs" align="center">
          <Text variant="title" align="center" numberOfLines={1} color={name ? 'primary' : 'tertiary'}>
            {name || t(TYPE_COPY[kind].groupPlaceholder ?? 'groups.namePlaceholder')}
          </Text>
          <Text variant="caption" tint={ramp.text}>
            {t(TYPE_COPY[kind].title).toUpperCase()}
          </Text>
        </Column>
        <Row gap="sm" align="center">
          <Row>
            <Avatar
              initials={profiles.initialsOf(viewerId)}
              imageUrl={viewerId ? profiles.byId.get(viewerId)?.avatarUrl : undefined}
              size={30}
              tint={me.soft}
              textColor={me.text}
            />
            {emails.map((email, index) => (
              <View key={email} style={{ marginLeft: -8, zIndex: -index - 1 }}>
                <Avatar
                  initials={email.slice(0, 1).toUpperCase()}
                  size={30}
                  tint={theme.color.surface}
                  textColor={theme.color.textSecondary}
                />
              </View>
            ))}
          </Row>
          <Text variant="callout" color="secondary">
            {emails.length === 0 ? t('newGroup.justYou') : t('newGroup.youAnd', { count: emails.length })}
          </Text>
        </Row>
      </Column>
    </Animated.View>
  );
}
