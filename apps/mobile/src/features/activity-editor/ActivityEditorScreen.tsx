import { COLOR_KEYS, findActivityNamed, formatDuration, type ColorKey } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { createActivity, setActivityArchived, updateActivity } from '@/db';
import { useConfirmDeleteActivity } from '@/features/activities';
import { useActivities, useActivity } from '@/hooks';
import { t } from '@/i18n';
import { headerActions } from '@/navigation/headerActions';
import { useTheme } from '@/theme';
import { ColorSwatches, Column, FormBlock, FormGroup, FormRow, FormScreen, Icon, Input, Section } from '@/ui';
import { SymbolField } from './SymbolField';
import { DEFAULT_SYMBOL } from './symbols';

const DEFAULT_DURATION_MIN = 60;

export function ActivityEditorScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isNew = !id || id === 'new';
  const activity = useActivity(isNew ? undefined : id);
  const { list } = useActivities();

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
  const duplicate = findActivityNamed(list, name, activity?.groupId ?? null, activity?.id);
  const canSave = name.trim().length > 0 && !duplicate;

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

  const confirmDelete = useConfirmDeleteActivity();
  const remove = () => {
    if (activity) void confirmDelete(activity, { onDeleted: finish });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: isNew ? 'New activity' : 'Activity',
          ...headerActions({
            left: [{ label: 'Cancel', sf: 'xmark', onPress: finish }],
            right: [
              {
                label: 'Save',
                sf: 'checkmark',
                variant: 'prominent',
                standalone: false,
                disabled: !canSave,
                onPress: () => void save(),
              },
            ],
          }),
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

        <Section
          title="Name"
          footer={
            duplicate
              ? t(duplicate.isArchived ? 'activities.duplicateHidden' : 'activities.duplicate', {
                  name: duplicate.name,
                })
              : undefined
          }
        >
          <FormGroup>
            <FormRow>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="Activity name"
                placeholderTextColor={theme.color.textTertiary}
                returnKeyType="done"
                autoFocus={isNew}
                style={{ ...theme.type.body, color: theme.color.text, flex: 1, minWidth: 200 }}
              />
            </FormRow>
            {duplicate ? (
              <FormRow
                label={t('activities.openExisting', { name: duplicate.name })}
                showChevron
                onPress={() =>
                  router.replace({ pathname: '/activity/[id]', params: { id: duplicate.id } })
                }
              />
            ) : null}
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

        <Section title={t('editor.look')}>
          <FormGroup>
            <FormBlock>
              <ColorSwatches value={color} onChange={setColor} />
            </FormBlock>
            <SymbolField value={symbol} color={color} onChange={setSymbol} />
          </FormGroup>
        </Section>

        {isNew ? null : (
          <FormGroup>
            <FormRow label="Delete activity" destructive onPress={remove} />
          </FormGroup>
        )}
      </FormScreen>
    </>
  );
}
