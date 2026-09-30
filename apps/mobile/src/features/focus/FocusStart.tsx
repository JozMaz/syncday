import { continuousFocus, type FocusConfig } from '@scheduler/core';
import { useState } from 'react';
import { View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Column, FilledButton, FormBlock, FormGroup, Icon, Section, Segmented, Text } from '@/ui';
import type { FocusMeta } from './useFocusSession';
import { ContinuousLength, type LengthChoice } from './ContinuousLength';
import { FOCUS_PRESETS } from './presets';

interface Props {
  meta: FocusMeta;
  /** When the event this session belongs to ends, in epoch milliseconds. */
  endsAt: number | null;
  onStart: (config: FocusConfig) => void;
}

const NO_BREAKS = 'noBreaks';
/** Shorter than this and running to the event's end is not worth offering. */
const MIN_UNTIL_END = 5;

export function FocusStart({ meta, endsAt, onStart }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(meta.color);
  const [preset, setPreset] = useState(FOCUS_PRESETS[0]!.id);
  const [now] = useState(Date.now);
  const untilEnd = endsAt !== null ? (endsAt - now) / 60_000 : 0;
  const endMinute =
    endsAt !== null && untilEnd >= MIN_UNTIL_END
      ? new Date(endsAt).getHours() * 60 + new Date(endsAt).getMinutes()
      : null;
  const [length, setLength] = useState<LengthChoice>(endMinute !== null ? 'untilEnd' : '60');

  const config = (): FocusConfig => {
    if (preset !== NO_BREAKS) {
      return (FOCUS_PRESETS.find((option) => option.id === preset) ?? FOCUS_PRESETS[0]!).config;
    }
    const minutes = length === 'untilEnd' ? (endsAt! - Date.now()) / 60_000 : Number(length);
    return continuousFocus(minutes);
  };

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
              options={[
                ...FOCUS_PRESETS.map((option) => ({ value: option.id, label: option.label })),
                { value: NO_BREAKS, label: t('focus.noBreaks') },
              ]}
              value={preset}
              onChange={setPreset}
            />
          </FormBlock>
          {preset === NO_BREAKS ? (
            <ContinuousLength value={length} onChange={setLength} endMinute={endMinute} />
          ) : null}
        </FormGroup>
      </Section>

      <FilledButton label={t('focus.start')} onPress={() => onStart(config())} />
    </Column>
  );
}
