import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '@/features/account';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Text } from '@/ui';
import { SignInButtons } from './SignInButtons';

const MARK = 72;

export function SignInScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const account = useAccount();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.color.bg,
        paddingHorizontal: theme.spacing.xl,
        paddingTop: insets.top,
        paddingBottom: insets.bottom + theme.spacing.xl,
        justifyContent: 'space-between',
      }}
    >
      <Column gap="lg" align="center" style={{ flex: 1, justifyContent: 'center' }}>
        <View
          style={{
            width: MARK,
            height: MARK,
            borderRadius: theme.radius.lg,
            backgroundColor: theme.ramp(theme.accentKey).soft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon
            name="calendar.day.timeline.left"
            size={36}
            tint={theme.ramp(theme.accentKey).text}
          />
        </View>

        <Column gap="sm" align="center">
          <Text variant="title" align="center">
            {t('onboarding.title')}
          </Text>
          <Text variant="body" color="secondary" align="center">
            {t('onboarding.body')}
          </Text>
        </Column>
      </Column>

      <Column gap="md">
        <SignInButtons account={account} />
        <Text variant="caption" color="tertiary" align="center">
          {t('onboarding.footer')}
        </Text>
      </Column>
    </View>
  );
}
