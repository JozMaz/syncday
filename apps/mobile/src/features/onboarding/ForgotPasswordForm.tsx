import { isEmail } from '@scheduler/core';
import { useState } from 'react';
import { t } from '@/i18n';
import { forgotPassword } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Field, FilledButton, Text } from '@/ui';

interface Props {
  onDone: () => void;
}

export function ForgotPasswordForm({ onDone }: Props) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!isEmail(email)) {
      setError(t('auth.emailInvalid'));
      return;
    }

    setBusy(true);
    setError(undefined);
    try {
      await forgotPassword(email);
      // The answer is the same either way, so this says what was done rather
      // than whether the address is known.
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Column gap="md">
        <Text variant="body" color="secondary">
          {t('auth.resetSent')}
        </Text>
        <FilledButton label={t('auth.backToSignIn')} onPress={onDone} />
      </Column>
    );
  }

  return (
    <Column gap="md">
      <Text variant="body" color="secondary">
        {t('auth.forgotBody')}
      </Text>

      <Field
        label={t('auth.email')}
        value={email}
        error={error}
        onChangeText={(value) => {
          setEmail(value);
          setError(undefined);
        }}
        placeholder="name@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
      />

      <FilledButton label={t('auth.sendResetLink')} busy={busy} onPress={() => void submit()} />

      <Text
        variant="callout"
        tint={theme.color.accent}
        align="center"
        onPress={onDone}
      >
        {t('auth.backToSignIn')}
      </Text>
    </Column>
  );
}
