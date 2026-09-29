import { validateCredentials } from '@scheduler/core';
import { useRef } from 'react';
import type { TextInput } from 'react-native';
import { t } from '@/i18n';
import { signInWithEmail } from '@/sync';
import { useTheme } from '@/theme';
import { Field, FilledButton, Column, Text } from '@/ui';
import { useAuthForm } from './useAuthForm';

const EMPTY = { email: '', password: '' };

export function SignInForm({ onForgot }: { onForgot: () => void }) {
  const theme = useTheme();
  const password = useRef<TextInput>(null);
  const form = useAuthForm(EMPTY, validateCredentials, (input) =>
    signInWithEmail(input.email, input.password),
  );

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
        textContentType="password"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={() => void form.run()}
      />

      {form.message ? (
        <Text variant="caption" tint={theme.color.danger}>
          {form.message}
        </Text>
      ) : null}

      <FilledButton label={t('auth.signIn')} busy={form.busy} onPress={() => void form.run()} />

      <Text variant="callout" tint={theme.color.accent} align="center" onPress={onForgot}>
        {t('auth.forgotLink')}
      </Text>
    </Column>
  );
}
