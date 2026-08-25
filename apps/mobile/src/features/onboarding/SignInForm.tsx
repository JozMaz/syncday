import { validateCredentials } from '@scheduler/core';
import { useRef } from 'react';
import type { TextInput } from 'react-native';
import { t } from '@/i18n';
import { signInWithEmail } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Text } from '@/ui';
import { AuthField } from './AuthField';
import { AuthSubmit } from './AuthSubmit';
import { useAuthForm } from './useAuthForm';

const EMPTY = { email: '', password: '' };

export function SignInForm() {
  const theme = useTheme();
  const password = useRef<TextInput>(null);
  const form = useAuthForm(EMPTY, validateCredentials, (input) =>
    signInWithEmail(input.email, input.password),
  );

  return (
    <Column gap="md">
      <AuthField
        label={t('auth.email')}
        value={form.values.email}
        error={form.errors.email}
        onChangeText={(value) => form.set('email', value)}
        placeholder="name@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => password.current?.focus()}
      />

      <AuthField
        ref={password}
        label={t('auth.password')}
        value={form.values.password}
        error={form.errors.password}
        onChangeText={(value) => form.set('password', value)}
        secureTextEntry
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void form.run()}
      />

      {form.message ? (
        <Text variant="caption" tint={theme.color.danger}>
          {form.message}
        </Text>
      ) : null}

      <AuthSubmit label={t('auth.signIn')} busy={form.busy} onPress={() => void form.run()} />
    </Column>
  );
}
