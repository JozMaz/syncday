import { ACCOUNT_PROFILES } from '@scheduler/core';
import { Stack } from 'expo-router';
import { Switch } from 'react-native';
import { TYPE_COPY } from '@/features/onboarding/accountTypeCopy';
import { t } from '@/i18n';
import { headerActions } from '@/navigation/headerActions';
import { useTheme } from '@/theme';
import { Appear, FilledButton, FormBlock, FormGroup, FormRow, FormScreen, Input, Section, Text } from '@/ui';
import { GroupKindPicker } from './new/GroupKindPicker';
import { GroupPreviewCard } from './new/GroupPreviewCard';
import { InviteEmails } from './new/InviteEmails';
import { PolicyChoice } from './new/PolicyChoice';
import { useNewGroupForm } from './new/useNewGroupForm';

export function NewGroupScreen() {
  const theme = useTheme();
  const form = useNewGroupForm();
  const ramp = theme.ramp(ACCOUNT_PROFILES[form.kind].color);

  return (
    <>
      <Stack.Screen
        options={{
          title: t('groups.create'),
          ...headerActions({
            right: [
              {
                label: t('newGroup.create'),
                sf: 'checkmark',
                variant: 'prominent',
                standalone: false,
                disabled: !form.canCreate,
                onPress: () => void form.create(),
              },
            ],
          }),
        }}
      />

      <FormScreen>
        <Appear>
          <GroupPreviewCard kind={form.kind} name={form.name.trim()} emails={form.valid} />
        </Appear>

        <GroupKindPicker value={form.kind} onChange={form.setKind} />

        <Section title={t('groups.nameTitle')}>
          <FormGroup>
            <FormBlock>
              <Input
                value={form.name}
                onChangeText={form.setName}
                placeholder={t(TYPE_COPY[form.kind].groupPlaceholder ?? 'groups.namePlaceholder')}
                placeholderTextColor={theme.color.textTertiary}
                autoCapitalize="words"
                returnKeyType="done"
                maxLength={60}
                style={{ ...theme.type.body, color: theme.color.text }}
              />
            </FormBlock>
          </FormGroup>
        </Section>

        <PolicyChoice value={form.policy} onChange={form.setPolicy} />

        {form.kind === 'group' ? (
          <Section footer={t('newGroup.practiceFooter')}>
            <FormGroup>
              <FormRow label={t('accountType.practice')}>
                <Switch value={form.practice} onValueChange={form.setPractice} />
              </FormRow>
            </FormGroup>
          </Section>
        ) : null}

        <InviteEmails
          emails={form.emails}
          onChange={form.setEmails}
          seats={form.seats}
          maxPeople={form.maxPeople}
        />

        {form.error ? (
          <Text variant="caption" tint={theme.color.danger}>
            {form.error}
          </Text>
        ) : null}

        <FilledButton
          label={form.valid.length > 0 ? t('newGroup.createAndInvite', { count: form.valid.length }) : t('newGroup.create')}
          tint={ramp.base}
          busy={form.busy}
          disabled={!form.canCreate}
          onPress={() => void form.create()}
        />
      </FormScreen>
    </>
  );
}
