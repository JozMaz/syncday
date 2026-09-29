import type { FocusConfig } from '@scheduler/core';
import { useState } from 'react';
import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, FilledButton, FormBlock, FormGroup, Icon, Section, Segmented, Text } from '@/ui';
import type { FocusMeta } from './useFocusSession';
import { FOCUS_PRESETS } from './presets';

interface Props {
  meta: FocusMeta;
  onStart: (config: FocusConfig) => void;
}

export function FocusStart({ meta, onStart }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(meta.color);
  const [preset, setPreset] = useState(FOCUS_PRESETS[0]!.id);
  const chosen = FOCUS_PRESETS.find((option) => option.id === preset) ?? FOCUS_PRESETS[0]!;

  return (
    <Column gap="xl">
      <Column gap="md" align="center">
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            backgroundColor: ramp.soft,
            borderWidth: 1,
            borderColor: ramp.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={meta.symbol} size={40} tint={ramp.text} effect="bounce" />
        </View>
        <Text variant="title" align="center">
          {meta.title}
        </Text>
        <Text variant="callout" color="secondary" align="center">
          {t('focus.intro')}
        </Text>
      </Column>

      <Section title={t('focus.rhythm')}>
        <FormGroup>
          <FormBlock>
            <Segmented
              options={FOCUS_PRESETS.map((option) => ({ value: option.id, label: option.label }))}
              value={preset}
              onChange={setPreset}
            />
          </FormBlock>
        </FormGroup>
      </Section>

      <FilledButton label={t('focus.start')} onPress={() => onStart(chosen.config)} />
    </Column>
  );
}
