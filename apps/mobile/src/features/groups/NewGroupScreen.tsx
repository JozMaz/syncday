import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { TextInput } from 'react-native';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';
import { usePaywall } from '@/features/premium';
import { createGroup, isLimitError, useSyncState } from '@/sync';
import { useTheme } from '@/theme';
import { Column, FormBlock, FormGroup, FormScreen, Section, Text } from '@/ui';

export function NewGroupScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { runNow } = useSyncState();
  const openPaywall = usePaywall();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const group = await createGroup(name.trim());
      await runNow();
      router.replace({ pathname: '/group/[id]', params: { id: group.id } });
    } catch (cause) {
      if (isLimitError(cause)) {
        router.back();
        openPaywall('largeGroups');
        return;
      }
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: t('groups.create'),
          unstable_headerRightItems: () => [
            headerButton({
              label: t('common.save'),
              sf: 'checkmark',
              variant: 'prominent',
              standalone: false,
              disabled: name.trim().length === 0 || busy,
              onPress: () => void save(),
            }),
          ],
        }}
      />

      <FormScreen>
        <Column gap="md">
          <Section title={t('groups.nameTitle')} footer={t('groups.createFooter')}>
            <FormGroup>
              <FormBlock>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={t('groups.namePlaceholder')}
                  placeholderTextColor={theme.color.textTertiary}
                  autoFocus
                  autoCapitalize="words"
                  returnKeyType="done"
                  onSubmitEditing={() => void save()}
                  style={{ ...theme.type.body, color: theme.color.text }}
                />
              </FormBlock>
            </FormGroup>
          </Section>

          {error ? (
            <Text variant="caption" tint={theme.color.danger}>
              {error}
            </Text>
          ) : null}
        </Column>
      </FormScreen>
    </>
  );
}
