import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { TextInput } from 'react-native';
import { useEntitlement } from '@/entitlements';
import { SymbolPicker } from '@/features/activity-editor';
import { usePaywall } from '@/features/premium';
import { useGroups } from '@/hooks';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';
import { useTheme } from '@/theme';
import { ColorSwatches, FormBlock, FormGroup, FormRow, FormScreen, Section } from '@/ui';
import { HabitAudienceField } from './HabitAudienceField';
import { HabitGoalFields } from './HabitGoalFields';
import { HabitPresetPicker } from './HabitPresetPicker';
import { HabitReminderFields } from './HabitReminderFields';
import { useHabitForm } from './useHabitForm';

export function HabitEditorScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const form = useHabitForm(id === 'new' ? undefined : id);
  const { draft, patch } = form;
  const finish = () => router.back();
  const { can } = useEntitlement();
  const { byId } = useGroups();
  const openPaywall = usePaywall();

  // A shared goal rides on the group owner's plan, a personal one on the viewer's.
  const unlocked = form.audience.groupId
    ? byId.get(form.audience.groupId)?.group.ownerPlan === 'pro'
    : can('habits');
  const save = () => (unlocked ? void form.save().then(finish) : openPaywall('habits'));

  return (
    <>
      <Stack.Screen
        options={{
          title: form.isNew ? t('habits.new') : t('habits.edit'),
          unstable_headerLeftItems: () => [
            headerButton({ label: t('common.cancel'), sf: 'xmark', onPress: finish }),
          ],
          unstable_headerRightItems: () => [
            headerButton({
              label: t('common.save'),
              sf: 'checkmark',
              variant: 'prominent',
              standalone: false,
              disabled: !form.canSave,
              onPress: save,
            }),
          ],
        }}
      />

      <FormScreen>
        {form.isNew ? (
          <Section title={t('habits.startFrom')}>
            <HabitPresetPicker selected={draft.name} onPick={(preset) => patch(preset)} />
          </Section>
        ) : null}

        <Section title={t('habits.name')}>
          <FormGroup>
            <FormBlock>
              <TextInput
                value={draft.name}
                onChangeText={(name) => patch({ name })}
                placeholder={t('habits.namePlaceholder')}
                placeholderTextColor={theme.color.textTertiary}
                returnKeyType="done"
                style={{ ...theme.type.body, color: theme.color.text }}
              />
            </FormBlock>
          </FormGroup>
        </Section>

        <HabitAudienceField value={form.audience} onChange={form.setAudience} />
        <HabitGoalFields draft={draft} onChange={patch} />
        <HabitReminderFields draft={draft} onChange={patch} />

        <Section title={t('habits.look')}>
          <FormGroup>
            <FormBlock>
              <ColorSwatches value={draft.color} onChange={(color) => patch({ color })} />
            </FormBlock>
            <FormBlock>
              <SymbolPicker
                value={draft.symbol}
                tint={theme.ramp(draft.color).base}
                onChange={(symbol) => patch({ symbol })}
              />
            </FormBlock>
          </FormGroup>
        </Section>

        {form.isNew ? null : (
          <FormGroup>
            <FormRow
              label={t('habits.delete')}
              destructive
              onPress={() => void form.remove().then(finish)}
            />
          </FormGroup>
        )}
      </FormScreen>
    </>
  );
}
