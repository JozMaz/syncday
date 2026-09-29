import { ACCOUNT_PROFILES, isEmail, type AccountType } from '@scheduler/core';
import { useState } from 'react';
import { Switch, TextInput } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { FilledButton, FormBlock, FormGroup, FormRow, Pressable, Section, Text } from '@/ui';
import { TYPE_COPY } from './accountTypeCopy';
import { OnboardingFrame } from './OnboardingFrame';
import { OnboardingHero } from './OnboardingHero';

/** Free groups hold three people: the owner and two more. */
const INVITE_SLOTS = 2;

interface Props {
  type: AccountType;
  busy: boolean;
  error: string | null;
  onCreate: (name: string, emails: string[], practice: boolean) => void;
  onSkip: () => void;
}

export function GroupSetupStep({ type, busy, error, onCreate, onSkip }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(ACCOUNT_PROFILES[type].color);
  const copy = TYPE_COPY[type];
  const [name, setName] = useState('');
  const [emails, setEmails] = useState<string[]>(Array(INVITE_SLOTS).fill(''));
  const valid = emails.map((email) => email.trim()).filter(isEmail);
  const [practice, setPractice] = useState(type === 'group');

  const input = { ...theme.type.body, color: theme.color.text };

  return (
    <OnboardingFrame
      footer={
        <>
          <FilledButton
            label={t('accountType.create')}
            tint={ramp.base}
            busy={busy}
            disabled={name.trim().length === 0}
            onPress={() => onCreate(name.trim(), valid, type === 'group' && practice)}
          />
          <Pressable haptic="selection" onPress={onSkip} style={{ paddingVertical: 8 }}>
            <Text variant="callout" color="secondary" align="center">
              {t('accountType.skip')}
            </Text>
          </Pressable>
        </>
      }
    >
      <OnboardingHero
        symbol={ACCOUNT_PROFILES[type].symbol}
        ramp={ramp}
        title={t('accountType.setupTitle', { type: t(copy.title).toLowerCase() })}
        body={t('accountType.setupBody')}
      />

      <FormGroup>
        <FormBlock>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={copy.groupPlaceholder ? t(copy.groupPlaceholder) : undefined}
            placeholderTextColor={theme.color.textTertiary}
            autoFocus
            autoCapitalize="words"
            returnKeyType="done"
            style={input}
          />
        </FormBlock>
      </FormGroup>

      {type === 'group' ? (
        <FormGroup>
          <FormRow label={t('accountType.practice')}>
            <Switch value={practice} onValueChange={setPractice} />
          </FormRow>
        </FormGroup>
      ) : null}

      <Section title={t('accountType.invitePeople')} footer={t('accountType.inviteFooter')}>
        <FormGroup>
          {emails.map((email, index) => (
            <FormBlock key={index}>
              <TextInput
                value={email}
                onChangeText={(text) =>
                  setEmails((current) => current.map((value, i) => (i === index ? text : value)))
                }
                placeholder={t('groups.invitePlaceholder')}
                placeholderTextColor={theme.color.textTertiary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={input}
              />
            </FormBlock>
          ))}
        </FormGroup>
      </Section>

      {error ? (
        <Text variant="caption" tint={theme.color.danger}>
          {error}
        </Text>
      ) : null}
    </OnboardingFrame>
  );
}
