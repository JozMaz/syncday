import { ACCOUNT_PROFILES, type AccountType } from '@scheduler/core';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { Appear, Column, FeatureLine, FilledButton, Pressable, Surface, Text } from '@/ui';
import { TYPE_COPY } from './accountTypeCopy';
import { OnboardingFrame } from './OnboardingFrame';
import { OnboardingHero } from './OnboardingHero';

interface Props {
  type: AccountType;
  onTryPro: () => void;
  onDone: () => void;
}

export function ProStep({ type, onTryPro, onDone }: Props) {
  const theme = useTheme();
  const ramp = theme.ramp(ACCOUNT_PROFILES[type].color);
  const copy = TYPE_COPY[type];

  return (
    <OnboardingFrame
      footer={
        <>
          <FilledButton label={t('accountType.tryPro')} tint={ramp.base} onPress={onTryPro} />
          <Pressable haptic="selection" onPress={onDone} style={{ paddingVertical: 8 }}>
            <Text variant="callout" color="secondary" align="center">
              {t('accountType.notNow')}
            </Text>
          </Pressable>
        </>
      }
    >
      <OnboardingHero
        symbol="crown.fill"
        ramp={ramp}
        title={t('accountType.proTitle', { type: t(copy.title).toLowerCase() })}
        body={t('accountType.proBody')}
      />
      <Surface radius="xl" style={{ padding: theme.spacing.lg }}>
        <Column gap="md">
          {copy.features.map((feature, index) => (
            <Appear key={feature.text} index={index} staggerMs={80}>
              <FeatureLine
                symbol={feature.symbol}
                text={t(feature.text)}
                tint={ramp.text}
                pro={feature.pro}
              />
            </Appear>
          ))}
        </Column>
      </Surface>
    </OnboardingFrame>
  );
}
