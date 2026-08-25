import { validateRegistration, type RegistrationInput } from '@scheduler/core';
import { useRef } from 'react';
import type { TextInput } from 'react-native';
import { t } from '@/i18n';
import { registerWithEmail } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Row, Text } from '@/ui';
import { AuthField } from './AuthField';
import { AuthSubmit } from './AuthSubmit';
import { useAuthForm } from './useAuthForm';

const EMPTY: RegistrationInput = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

export function RegisterForm() {
  const theme = useTheme();
  const last = useRef<TextInput>(null);
  const email = useRef<TextInput>(null);
  const password = useRef<TextInput>(null);
  const confirm = useRef<TextInput>(null);

  const form = useAuthForm(EMPTY, validateRegistration, registerWithEmail);

  return (
    <Column gap="md">
      <Row gap="md">
        <Column style={{ flex: 1 }}>
          <AuthField
            label={t('auth.firstName')}
            value={form.values.firstName}
            error={form.errors.firstName}
            onChangeText={(value) => form.set('firstName', value)}
            autoCapitalize="words"
            textContentType="givenName"
            returnKeyType="next"
            onSubmitEditing={() => last.current?.focus()}
          />
        </Column>
        <Column style={{ flex: 1 }}>
          <AuthField
            ref={last}
            label={t('auth.lastName')}
            value={form.values.lastName}
            error={form.errors.lastName}
            onChangeText={(value) => form.set('lastName', value)}
            autoCapitalize="words"
            textContentType="familyName"
            returnKeyType="next"
            onSubmitEditing={() => email.current?.focus()}
          />
        </Column>
      </Row>

      <AuthField
        ref={email}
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
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirm.current?.focus()}
      />

      <AuthField
        ref={confirm}
        label={t('auth.confirmPassword')}
        value={form.values.confirmPassword}
        error={form.errors.confirmPassword}
        onChangeText={(value) => form.set('confirmPassword', value)}
        secureTextEntry
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => void form.run()}
      />

      {form.message ? (
        <Text variant="caption" tint={theme.color.danger}>
          {form.message}
        </Text>
      ) : null}

      <AuthSubmit label={t('auth.createAccount')} busy={form.busy} onPress={() => void form.run()} />
    </Column>
  );
}
