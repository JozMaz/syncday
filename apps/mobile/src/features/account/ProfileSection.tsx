import { fullName } from '@scheduler/core';
import { useEffect, useState } from 'react';
import { TextInput } from 'react-native';
import { t } from '@/i18n';
import { updateProfile, useSession } from '@/sync';
import { useTheme } from '@/theme';
import { FormGroup, FormRow, Row, Section, Text } from '@/ui';

interface FieldProps {
  label: string;
  value: string;
  placeholder: string;
  onCommit: (value: string) => void;
}

function NameField({ label, value, placeholder, onCommit }: FieldProps) {
  const theme = useTheme();
  const [draft, setDraft] = useState(value);

  useEffect(() => setDraft(value), [value]);

  return (
    <Row
      align="center"
      gap="md"
      style={{
        minHeight: 44,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.sm,
      }}
    >
      <Text variant="body" style={{ minWidth: 96 }}>
        {label}
      </Text>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onBlur={() => {
          if (draft.trim() !== value) onCommit(draft.trim());
        }}
        placeholder={placeholder}
        placeholderTextColor={theme.color.textTertiary}
        autoCapitalize="words"
        style={{ ...theme.type.body, flex: 1, color: theme.color.text, textAlign: 'right' }}
      />
    </Row>
  );
}

/**
 * The name other members of a group see next to an event, which is the only
 * reason the app asks for one at all.
 */
export function ProfileSection() {
  const { account, refresh } = useSession();
  if (!account) return null;

  const save = (patch: { firstName?: string; lastName?: string }) => {
    void updateProfile(patch).then(refresh).catch(() => undefined);
  };

  return (
    <Section title={t('profile.title')} footer={t('profile.footer')}>
      <FormGroup>
        <NameField
          label={t('profile.firstName')}
          value={account.firstName ?? ''}
          placeholder={t('profile.firstNamePlaceholder')}
          onCommit={(firstName) => save({ firstName })}
        />
        <NameField
          label={t('profile.lastName')}
          value={account.lastName ?? ''}
          placeholder={t('profile.lastNamePlaceholder')}
          onCommit={(lastName) => save({ lastName })}
        />
        <FormRow label={t('account.signedInAs')} detail={account.email ?? '—'} />
      </FormGroup>
    </Section>
  );
}
