import { COLOR_KEYS, formatDuration, type ColorKey } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Switch, TextInput, View } from 'react-native';
import { createActivity, deleteActivity, setActivityArchived, updateActivity } from '@/db';
import { useActivity } from '@/hooks';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';
import { useTheme } from '@/theme';
import { ColorSwatches, Column, FormBlock, FormGroup, FormRow, FormScreen, Icon, Section } from '@/ui';
import { SymbolPicker } from './SymbolPicker';
import { DEFAULT_SYMBOL } from './symbols';

const DEFAULT_DURATION_MIN = 60;

export function ActivityEditorScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isNew = !id || id === 'new';
  const activity = useActivity(isNew ? undefined : id);

  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState<string>(DEFAULT_SYMBOL);
  const [color, setColor] = useState<ColorKey>(COLOR_KEYS[10]);

  useEffect(() => {
    if (!activity) return;
    setName(activity.name);
    setSymbol(activity.symbol);
    setColor(activity.color);
  }, [activity]);

  const ramp = theme.ramp(color);
  const finish = () => router.back();

  const save = async () => {
    const trimmed = name.trim();
    if (isNew) {
      await createActivity({
        name: trimmed,
        symbol,
        color,
        defaultDurationMin: DEFAULT_DURATION_MIN,
      });
    } else {
      await updateActivity(id, { name: trimmed, symbol, color });
    }
    finish();
  };

  const remove = async () => {
    if (isNew) return;
    await deleteActivity(id);
    finish();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: isNew ? 'New activity' : 'Activity',
          unstable_headerLeftItems: () => [
            headerButton({ label: 'Cancel', sf: 'xmark', onPress: finish }),
          ],
          unstable_headerRightItems: () => [
            headerButton({
              label: 'Save',
              sf: 'checkmark',
              variant: 'prominent',
              standalone: false,
              disabled: name.trim().length === 0,
              onPress: () => void save(),
            }),
          ],
        }}
      />

      <FormScreen>
        <View style={{ alignItems: 'center', paddingVertical: theme.spacing.md }}>
          <View
            style={{
              width: 76,
              height: 76,
              borderRadius: theme.radius.xl,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: ramp.soft,
            }}
          >
            <Icon name={symbol} size={34} tint={ramp.text} />
          </View>
        </View>

        <Section title="Name">
          <FormGroup>
            <FormRow>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Activity name"
                placeholderTextColor={theme.color.textTertiary}
                returnKeyType="done"
                autoFocus={isNew}
                style={{ ...theme.type.body, color: theme.color.text, flex: 1, minWidth: 200 }}
              />
            </FormRow>
            <FormRow
              label="Default length"
              detail={formatDuration(activity?.defaultDurationMin ?? DEFAULT_DURATION_MIN)}
            />
            {isNew ? null : (
              <FormRow label={t('activities.showInPicker')}>
                <Switch
                  value={!activity?.isArchived}
                  onValueChange={(shown) => void setActivityArchived(id, !shown)}
                />
              </FormRow>
            )}
          </FormGroup>
        </Section>

        <Section title="Color">
          <FormGroup>
            <FormBlock>
              <ColorSwatches value={color} onChange={setColor} />
            </FormBlock>
          </FormGroup>
        </Section>

        <Section title="Icon">
          <SymbolPicker value={symbol} tint={ramp.base} onChange={setSymbol} />
        </Section>

        {isNew ? null : (
          <FormGroup>
            <FormRow label="Delete activity" destructive onPress={() => void remove()} />
          </FormGroup>
        )}
      </FormScreen>
    </>
  );
}
