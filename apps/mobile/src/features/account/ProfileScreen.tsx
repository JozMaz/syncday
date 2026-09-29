import {
  displayName,
  initials,
  profileColour,
  validateProfile,
  type ColorKey,
  type ProfileInput,
} from '@scheduler/core';
import { Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { t } from '@/i18n';
import { accountProfile, avatarSource, resendVerification, updateProfile, useSession } from '@/sync';
import { useTheme } from '@/theme';
import {
  ColorSwatches,
  Column,
  Field,
  FilledButton,
  FormBlock,
  FormGroup,
  FormRow,
  FormScreen,
  Row,
  Section,
  Text,
} from '@/ui';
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
  const [busy, setBusy] = useState(false);

  // The picker and the colour write straight to the account, so the fields
  // follow whatever comes back rather than holding a stale copy.
  useEffect(() => {
    setValues({ firstName: account?.firstName ?? '', lastName: account?.lastName ?? '' });
  }, [account?.firstName, account?.lastName]);

  if (!account) return null;

  const profile = accountProfile(account);
  const colour = profileColour(profile);

  const set = <K extends keyof ProfileInput>(field: K, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const changed =
    values.firstName.trim() !== (account.firstName ?? '') ||
    values.lastName.trim() !== (account.lastName ?? '');

  const send = async (patch: Parameters<typeof updateProfile>[0]) => {
    setBusy(true);
    setMessage(null);
    try {
      adopt(await updateProfile(patch));
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const confirmAddress = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const { sent } = await resendVerification();
      // Without a mail provider the request succeeds and nothing arrives, which
      // would otherwise look like the link simply never came.
      setMessage(sent ? t('profile.emailSent') : t('profile.emailNotConfigured'));
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    const found = validateProfile(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    await send({ firstName: values.firstName.trim(), lastName: values.lastName.trim() });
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
              colour={colour}
              onChanged={() => setMessage(null)}
              hint={t('profile.photoHint')}
            />
            <Text variant="headline">{displayName(profile)}</Text>
          </Column>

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
                onSubmitEditing={() => void saveName()}
              />
            </Column>
          </Row>

          <Section title={t('profile.colourTitle')} footer={t('profile.colourFooter')}>
            <FormGroup>
              <FormBlock>
                <ColorSwatches
                  value={colour}
                  onChange={(next: ColorKey) => void send({ color: next })}
                />
              </FormBlock>
            </FormGroup>
          </Section>

          <Section
            title={t('profile.accountTitle')}
            footer={account.emailVerified ? undefined : t('profile.emailUnverified')}
          >
            <FormGroup>
              <FormRow label={t('auth.email')} detail={account.email ?? '—'} />
              <FormRow
                label={t('profile.emailStatus')}
                detail={account.emailVerified ? t('profile.emailOk') : t('profile.emailPending')}
                showChevron={!account.emailVerified}
                disabled={busy}
                onPress={account.emailVerified ? undefined : () => void confirmAddress()}
              />
              <FormRow
                label={t('profile.plan')}
                detail={account.plan === 'pro' ? t('premium.pro') : t('premium.free')}
              />
            </FormGroup>
          </Section>

          {message ? (
            <Text variant="caption" tint={theme.color.danger}>
              {message}
            </Text>
          ) : null}

          <FilledButton
            label={t('common.save')}
            busy={busy}
            disabled={!changed}
            onPress={() => void saveName()}
          />
        </Column>
      </FormScreen>
    </>
  );
}
