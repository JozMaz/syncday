import { ACCOUNT_PROFILES, ACCOUNT_TYPES, type AccountType } from '@scheduler/core';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Appear, Column, FilledButton } from '@/ui';
import { AccountTypeCard } from './AccountTypeCard';
import { OnboardingFrame } from './OnboardingFrame';
import { OnboardingHero } from './OnboardingHero';

interface Props {
  value: AccountType;
  onChange: (type: AccountType) => void;
  onContinue: () => void;
  busy?: boolean;
  inSheet?: boolean;
}

export function AccountTypeStep({ value, onChange, onContinue, busy, inSheet }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(ACCOUNT_PROFILES[value].color);

  return (
    <OnboardingFrame
      inSheet={inSheet}
      footer={
        <FilledButton label={t('accountType.continue')} tint={ramp.base} busy={busy} onPress={onContinue} />
      }
    >
      <OnboardingHero
        symbol={ACCOUNT_PROFILES[value].symbol}
        ramp={ramp}
        title={t('accountType.title')}
        body={t('accountType.body')}
      />
      <Column gap="md">
        {ACCOUNT_TYPES.map((type, index) => (
          <Appear key={type} index={index} staggerMs={70}>
            <AccountTypeCard type={type} selected={type === value} onSelect={() => onChange(type)} />
          </Appear>
        ))}
      </Column>
    </OnboardingFrame>
  );
}
