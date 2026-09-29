import type { ColorKey } from '@scheduler/core';
import { useState } from 'react';
import { View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { FormRow, Icon } from '@/ui';
import { SymbolSheet } from './SymbolSheet';

interface Props {
  value: string;
  color: ColorKey;
  onChange: (symbol: SFSymbol) => void;
}

const TILE = 32;

/** A row showing the chosen icon; tapping it opens every icon in a sheet. */
export function SymbolField({ value, color, onChange }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(color);
  const [open, setOpen] = useState(false);

  return (
    <>
      <FormRow label={t('icons.title')} onPress={() => setOpen(true)} showChevron>
        <View
          style={{
            width: TILE,
            height: TILE,
            borderRadius: TILE / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: ramp.soft,
          }}
        >
          <Icon name={value} size={16} tint={ramp.text} />
        </View>
      </FormRow>
      <SymbolSheet
        visible={open}
        value={value}
        tint={ramp.base}
        onPick={onChange}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
