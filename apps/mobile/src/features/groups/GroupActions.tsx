import { groupColour, todayIn, type Group } from '@scheduler/core';
import { useRouter } from 'expo-router';
import { Alert, Platform, View } from 'react-native';
import { usePaywall } from '@/features/premium';
import { useSettings } from '@/hooks';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Pressable, Row, Text } from '@/ui';

interface Props {
  group: Group;
  canInvite: boolean;
  canPlan: boolean;
  onInvite: (email: string) => void;
}

interface Action {
  key: string;
  symbol: string;
  label: string;
  locked?: boolean;
  onPress: () => void;
}

/**
 * Pro sits on the icon as a small crown rather than as a badge beside the
 * label: three tiles share a phone's width, and a badge there runs past the
 * tile's edge.
 */
function LockedMark() {
  const theme = useTheme();
  return (
    <View
      style={{
        position: 'absolute',
        top: -3,
        right: -5,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: theme.color.accent,
        borderWidth: 2,
        borderColor: theme.color.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="crown.fill" size={9} tint={theme.color.onAccent} />
    </View>
  );
}

/** The three things people come to a group for, as round buttons like a contact card's. */
export function GroupActions({ group, canInvite, canPlan, onInvite }: Props) {
  const theme = useTheme();
  const router = useRouter();
  const openPaywall = usePaywall();
  const { timeZone } = useSettings();
  const ramp = theme.ramp(groupColour(group));
  const pro = group.ownerPlan === 'pro';

  const askEmail = () =>
    Alert.prompt(
      t('groups.inviteTitle'),
      t('groups.invitePromptBody', { group: group.name }),
      (email) => email?.trim() && onInvite(email.trim()),
      'plain-text',
      '',
      'email-address',
    );

  const actions: Action[] = [
    // The prompt is iOS-only; on Android the invite field further down does it.
    ...(canInvite && Platform.OS === 'ios'
      ? [{ key: 'invite', symbol: 'person.badge.plus', label: t('groups.actionInvite'), onPress: askEmail }]
      : []),
    ...(canPlan
      ? [
          {
            key: 'plan',
            symbol: 'calendar.badge.plus',
            label: t('groups.actionPlan'),
            onPress: () =>
              router.push({ pathname: '/event/new', params: { groupId: group.id, date: todayIn(timeZone) } }),
          },
        ]
      : []),
    {
      key: 'free',
      symbol: 'person.3.sequence.fill',
      label: t('groups.actionFree'),
      locked: !pro,
      onPress: () =>
        pro ? router.push({ pathname: '/team/[id]', params: { id: group.id } }) : openPaywall('largeGroups'),
    },
  ];

  return (
    <Row gap="sm">
      {actions.map((action) => (
        <Pressable
          key={action.key}
          haptic="light"
          scaleOnPress
          dimOnPress={false}
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={{
            flex: 1,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.color.surface,
            paddingVertical: theme.spacing.md,
          }}
        >
          <Column gap="sm" align="center">
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: ramp.soft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={action.symbol} size={19} tint={ramp.text} />
              {action.locked ? <LockedMark /> : null}
            </View>
            <Text variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ paddingHorizontal: 4 }}>
              {action.label}
            </Text>
          </Column>
        </Pressable>
      ))}
    </Row>
  );
}
