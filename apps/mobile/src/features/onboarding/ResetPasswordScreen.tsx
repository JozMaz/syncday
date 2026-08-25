import { validateNewPassword, type NewPasswordInput } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { resetPassword } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Field, FilledButton, Text } from '@/ui';

const EMPTY: NewPasswordInput = { password: '', confirmPassword: '' };

/**
 * Reached from a link in an email, which may well be opened on a device nobody
 * is signed in on — so this sits outside the account gate and carries no
 * session of its own.
 */
export function ResetPasswordScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token } = useLocalSearchParams<{ token: string }>();
  const confirm = useRef<TextInput>(null);

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof NewPasswordInput, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof NewPasswordInput>(field: K, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const submit = async () => {
    const found = validateNewPassword(values);
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await resetPassword(token, values.password);
      setDone(true);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: t('auth.resetTitle') }} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: theme.color.bg }}
      >
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: theme.spacing.xl,
            paddingTop: insets.top + theme.spacing.xxl,
            paddingBottom: insets.bottom + theme.spacing.xl,
            gap: theme.spacing.lg,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <Text variant="title">{t('auth.resetTitle')}</Text>

          {done ? (
            <Column gap="lg">
              <Text variant="body" color="secondary">
                {t('auth.resetDone')}
              </Text>
              <FilledButton
                label={t('auth.backToSignIn')}
                onPress={() => router.replace('/')}
              />
            </Column>
          ) : (
            <Column gap="md">
              <Text variant="body" color="secondary">
                {t('auth.resetBody')}
              </Text>

              <Field
                label={t('auth.password')}
                value={values.password}
                error={errors.password}
                onChangeText={(value) => set('password', value)}
                secureTextEntry
                textContentType="newPassword"
                returnKeyType="next"
                onSubmitEditing={() => confirm.current?.focus()}
              />

              <Field
                ref={confirm}
                label={t('auth.confirmPassword')}
                value={values.confirmPassword}
                error={errors.confirmPassword}
                onChangeText={(value) => set('confirmPassword', value)}
                secureTextEntry
                textContentType="newPassword"
                returnKeyType="go"
                onSubmitEditing={() => void submit()}
              />

              {message ? (
                <Text variant="caption" tint={theme.color.danger}>
                  {message}
                </Text>
              ) : null}

              <FilledButton
                label={t('auth.setPassword')}
                busy={busy}
                onPress={() => void submit()}
              />
            </Column>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
