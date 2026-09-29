import type { PremiumFeature } from '@scheduler/core';
import { useTheme } from '@/theme';
import { FormGroup, FormRow, Icon, ProBadge } from '@/ui';
import { usePaywall } from './usePaywall';

interface Props {
  feature: PremiumFeature;
  label: string;
}

export function LockedRow({ feature, label }: Props) {
  const theme = useTheme();
  const openPaywall = usePaywall();

  return (
    <FormGroup>
      <FormRow label={label} onPress={() => openPaywall(feature)} showChevron>
        <Icon name="lock.fill" size={13} tint={theme.color.textTertiary} />
        <ProBadge />
      </FormRow>
    </FormGroup>
  );
}
