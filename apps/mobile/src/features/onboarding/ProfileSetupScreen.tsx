import {
  initials,
  profileColour,
  validateProfile,
  type ProfileInput,
} from '@scheduler/core';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { accountProfile, avatarSource, updateProfile, useSession } from '@/sync';
import { useTheme } from '@/theme';
import { Field, FilledButton, Column, Row, Text } from '@/ui';
import { AvatarPicker } from '@/features/account';

/**
 * The step after an account exists. Apple and Google hand over a name, so this
 * usually just needs confirming; an address-and-password sign-up starts blank.
 */
export function ProfileSetupScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { account, adopt } = useSession();
  const last = useRef<TextInput>(null);

  const [values, setValues] = useState<ProfileInput>({
    firstName: account?.firstName ?? '',
    lastName: account?.lastName ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileInput, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof ProfileInput>(field: K, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const finish = async () => {
    const found = validateProfile(values);
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      adopt(
        await updateProfile({
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          onboarded: true,
        }),
      );
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: theme.color.bg }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.xl,
          paddingTop: insets.top + theme.spacing.xxl,
          paddingBottom: insets.bottom + theme.spacing.xl,
          gap: theme.spacing.xl,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Column gap="sm" align="center">
          <Text variant="title" align="center">
            {t('profile.setupTitle')}
          </Text>
          <Text variant="body" color="secondary" align="center">
            {t('profile.setupBody')}
          </Text>
        </Column>

        <AvatarPicker
          source={avatarSource(account?.avatarUrl)}
          initials={initials({
            ...(account ? accountProfile(account) : null)!,
            firstName: values.firstName || null,
            lastName: values.lastName || null,
          })}
          colour={account ? profileColour(accountProfile(account)) : 'blue'}
          onChanged={() => setMessage(null)}
          hint={t('profile.photoHint')}
        />

        <Row gap="md">
          <Column style={{ flex: 1 }}>
            <Field
              label={t('auth.firstName')}
              value={values.firstName}
              error={errors.firstName}
              onChangeText={(value) => set('firstName', value)}
              autoCapitalize="words"
              textContentType="givenName"
              returnKeyType="next"
              onSubmitEditing={() => last.current?.focus()}
            />
          </Column>
          <Column style={{ flex: 1 }}>
            <Field
              ref={last}
              label={t('auth.lastName')}
              value={values.lastName}
              error={errors.lastName}
              onChangeText={(value) => set('lastName', value)}
              autoCapitalize="words"
              textContentType="familyName"
              returnKeyType="go"
              onSubmitEditing={() => void finish()}
            />
          </Column>
        </Row>

        {message ? (
          <Text variant="caption" tint={theme.color.danger}>
            {message}
          </Text>
        ) : null}

        <FilledButton label={t('profile.setupContinue')} busy={busy} onPress={() => void finish()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
