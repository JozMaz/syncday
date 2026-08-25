import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccount } from '@/features/account';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, Icon, Pressable, Text } from '@/ui';
import { AuthDivider } from './AuthDivider';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { RegisterForm } from './RegisterForm';
import { SignInButtons } from './SignInButtons';
import { SignInForm } from './SignInForm';

type Mode = 'signIn' | 'register' | 'forgot';

const MARK = 64;

/**
 * One screen for both, because Apple and Google make no distinction: the first
 * time through creates the account. Only the address-and-password path needs
 * two forms, so the switch changes those and leaves the providers alone.
 */
export function AuthScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const [mode, setMode] = useState<Mode>('register');

  const registering = mode === 'register';
  const forgotten = mode === 'forgot';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: theme.color.bg }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.xl,
          paddingTop: insets.top + theme.spacing.xl,
          paddingBottom: insets.bottom + theme.spacing.xl,
          gap: theme.spacing.xl,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <Column gap="lg" align="center">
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
              size={32}
              tint={theme.ramp(theme.accentKey).text}
            />
          </View>

          <Column gap="sm" align="center">
            <Text variant="title" align="center">
              {forgotten
                ? t('auth.forgotTitle')
                : registering
                  ? t('auth.registerTitle')
                  : t('auth.signInTitle')}
            </Text>
            {forgotten ? null : (
              <Text variant="body" color="secondary" align="center">
                {registering ? t('auth.registerBody') : t('onboarding.footer')}
              </Text>
            )}
          </Column>
        </Column>

        {forgotten ? (
          <ForgotPasswordForm onDone={() => setMode('signIn')} />
        ) : (
          <>
            <SignInButtons account={account} />

            <AuthDivider />

            {registering ? <RegisterForm onForgot={undefined} /> : (
              <SignInForm onForgot={() => setMode('forgot')} />
            )}

            <Pressable
              haptic="selection"
              onPress={() => setMode(registering ? 'signIn' : 'register')}
            >
              <Text variant="callout" tint={theme.color.accent} align="center">
                {registering ? t('auth.haveAccount') : t('auth.needAccount')}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
