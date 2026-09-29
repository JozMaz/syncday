import { validateRegistration, type RegistrationInput } from '@scheduler/core';
import { useRef } from 'react';
import type { TextInput } from 'react-native';
import { t } from '@/i18n';
import { registerWithEmail } from '@/sync';
import { useTheme } from '@/theme';
import { Field, FilledButton, Column, Text } from '@/ui';
import { useAuthForm } from './useAuthForm';

const EMPTY: RegistrationInput = { email: '', password: '', confirmPassword: '' };

export function RegisterForm(_: { onForgot?: undefined }) {
  const theme = useTheme();
  const password = useRef<TextInput>(null);
  const confirm = useRef<TextInput>(null);

  const form = useAuthForm(EMPTY, validateRegistration, registerWithEmail);

  return (
    <Column gap="md">
      <Field
        label={t('auth.email')}
        value={form.values.email}
        error={form.errors.email}
        onChangeText={(value) => form.set('email', value)}
        placeholder="name@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="username"
        autoComplete="email"
        returnKeyType="next"
        onSubmitEditing={() => password.current?.focus()}
      />

      <Field
        ref={password}
        label={t('auth.password')}
        value={form.values.password}
        error={form.errors.password}
        onChangeText={(value) => form.set('password', value)}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="next"
        onSubmitEditing={() => confirm.current?.focus()}
      />

      <Field
        ref={confirm}
        label={t('auth.confirmPassword')}
        value={form.values.confirmPassword}
        error={form.errors.confirmPassword}
        onChangeText={(value) => form.set('confirmPassword', value)}
        secureTextEntry
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={() => void form.run()}
      />

      {form.message ? (
        <Text variant="caption" tint={theme.color.danger}>
          {form.message}
        </Text>
      ) : null}

      <FilledButton label={t('auth.createAccount')} busy={form.busy} onPress={() => void form.run()} />
    </Column>
  );
}
