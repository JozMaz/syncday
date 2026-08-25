import { displayName, initials, profileColour } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { t } from '@/i18n';
import { accountProfile, avatarSource, useSession } from '@/sync';
import { ROW_HEIGHT, useTheme } from '@/theme';
import { Avatar, Column, Icon, Pressable, Row, Section, Text } from '@/ui';

/** The way into the profile page, showing enough of it to be worth tapping. */
export function ProfileSection() {
  const theme = useTheme();
  const router = useRouter();
  const { account } = useSession();
  if (!account) return null;

  const profile = accountProfile(account);
  const ramp = theme.ramp(profileColour(profile));

  return (
    <Section title={t('profile.title')}>
      <Pressable haptic="selection" onPress={() => router.push('/profile')}>
        <Row
          gap="md"
          align="center"
          style={{
            minHeight: ROW_HEIGHT + 16,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.color.surface,
            borderRadius: theme.radius.lg,
          }}
        >
          <Avatar
            initials={initials(profile)}
            imageUrl={avatarSource(account.avatarUrl)}
            size={48}
            tint={ramp.soft}
            textColor={ramp.text}
          />

          <Column gap="xs" style={{ flex: 1 }}>
            <Text variant="headline" numberOfLines={1}>
              {displayName(profile)}
            </Text>
            <Text variant="caption" color="secondary" numberOfLines={1}>
              {account.email ?? '—'}
            </Text>
          </Column>

          <Icon name="chevron.right" size={13} tint={theme.color.textTertiary} />
        </Row>
      </Pressable>
    </Section>
  );
}
