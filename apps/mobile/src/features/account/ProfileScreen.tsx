import { displayName, initials, validateProfile, type ProfileInput } from '@scheduler/core';
import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { t } from '@/i18n';
import { avatarSource, updateProfile, useSession } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Field, FilledButton, FormGroup, FormRow, FormScreen, Row, Section, Text } from '@/ui';
import { AvatarPicker } from './AvatarPicker';

export function ProfileScreen() {
  const theme = useTheme();
  const { account, adopt } = useSession();
  const last = useRef<TextInput>(null);

  const [values, setValues] = useState<ProfileInput>({
    firstName: account?.firstName ?? '',
    lastName: account?.lastName ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileInput, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  // The picker writes straight to the account, so the fields follow it back.
  useEffect(() => {
    setValues({ firstName: account?.firstName ?? '', lastName: account?.lastName ?? '' });
  }, [account?.firstName, account?.lastName]);

  if (!account) return null;

  const set = <K extends keyof ProfileInput>(field: K, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
    setSaved(false);
  };

  const changed =
    values.firstName.trim() !== (account.firstName ?? '') ||
    values.lastName.trim() !== (account.lastName ?? '');

  const save = async () => {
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
        }),
      );
      setSaved(true);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const profile = {
    id: account.id,
    email: account.email,
    firstName: account.firstName,
    lastName: account.lastName,
    avatarUrl: null,
    updatedAt: '',
  };

  return (
    <>
      <Stack.Screen options={{ title: t('profile.title') }} />

      <FormScreen>
        <Column gap="xl">
          <Column gap="sm" align="center">
            <AvatarPicker
              source={avatarSource(account.avatarUrl)}
              initials={initials(profile)}
              onChanged={() => setMessage(null)}
              hint={t('profile.photoHint')}
            />
            <Text variant="headline">{displayName(profile)}</Text>
          </Column>

          <Section title={t('profile.nameTitle')}>
            <Row gap="md">
              <Column style={{ flex: 1 }}>
                <Field
                  label={t('auth.firstName')}
                  value={values.firstName}
                  error={errors.firstName}
                  onChangeText={(value) => set('firstName', value)}
                  autoCapitalize="words"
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
                  returnKeyType="go"
                  onSubmitEditing={() => void save()}
                />
              </Column>
            </Row>
          </Section>

          <Section
            title={t('profile.accountTitle')}
            footer={account.emailVerified ? undefined : t('profile.emailUnverified')}
          >
            <FormGroup>
              <FormRow label={t('auth.email')} detail={account.email ?? '—'} />
              <FormRow
                label={t('profile.emailStatus')}
                detail={
                  account.emailVerified ? t('profile.emailOk') : t('profile.emailPending')
                }
              />
              <FormRow label={t('profile.plan')} detail={account.plan} />
            </FormGroup>
          </Section>

          {message ? (
            <Text variant="caption" tint={theme.color.danger}>
              {message}
            </Text>
          ) : null}

          {saved && !changed ? (
            <Text variant="caption" color="tertiary" align="center">
              {t('profile.saved')}
            </Text>
          ) : null}

          <FilledButton
            label={t('common.save')}
            busy={busy}
            disabled={!changed}
            onPress={() => void save()}
          />
        </Column>
      </FormScreen>
    </>
  );
}
