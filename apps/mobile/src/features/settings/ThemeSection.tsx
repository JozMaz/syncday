import {
  ACCENT_KEYS,
  effectiveAccent,
  isAccentLocked,
  type ColorKey,
  type ThemeMode,
} from '@scheduler/core';
import { updateSettings } from '@/db';
import { useEntitlement } from '@/entitlements';
import { usePaywall } from '@/features/premium';
import { t } from '@/i18n';
import { useThemeSettings } from '@/theme';
import { ColorSwatches, Column, FormBlock, FormGroup, Section, Segmented } from '@/ui';
import { ThemePicker } from './ThemePicker';

const MODES: readonly { value: ThemeMode; label: string }[] = [
  { value: 'system', label: t('settings.themeSystem') },
  { value: 'light', label: t('settings.themeLight') },
  { value: 'dark', label: t('settings.themeDark') },
];

const setMode = (themeMode: ThemeMode) => void updateSettings({ themeMode });
const setLight = (accentLight: ColorKey) => void updateSettings({ accentLight });
const setDark = (accentDark: ColorKey) => void updateSettings({ accentDark });

export function ThemeSection() {
  const settings = useThemeSettings();
  const { plan, isPro } = useEntitlement();
  const openPaywall = usePaywall();
  const showPaywall = () => openPaywall('customAccent');

  return (
    <Column gap="xl">
      <Section title={t('settings.appearance')}>
        <FormGroup>
          <FormBlock title={t('settings.theme')}>
            <Segmented options={MODES} value={settings.themeMode} onChange={setMode} />
          </FormBlock>
          <FormBlock title={t('settings.look')}>
            <ThemePicker />
          </FormBlock>
        </FormGroup>
      </Section>

      <Section
        title={t('settings.accentLight')}
        footer={isPro ? t('settings.accentFooter') : t('settings.accentFooterFree')}
      >
        <FormGroup>
          <FormBlock>
            <ColorSwatches
              value={effectiveAccent(settings, 'light', plan)}
              onChange={setLight}
              scheme="light"
              options={ACCENT_KEYS}
              isLocked={(color) => isAccentLocked(color, 'light', plan)}
              onLocked={showPaywall}
            />
          </FormBlock>
        </FormGroup>
      </Section>

      <Section title={t('settings.accentDark')}>
        <FormGroup>
          <FormBlock>
            <ColorSwatches
              value={effectiveAccent(settings, 'dark', plan)}
              onChange={setDark}
              scheme="dark"
              options={ACCENT_KEYS}
              isLocked={(color) => isAccentLocked(color, 'dark', plan)}
              onLocked={showPaywall}
            />
          </FormBlock>
        </FormGroup>
      </Section>
    </Column>
  );
}
