import { ACCENT_KEYS, type ColorKey, type ThemeMode } from '@scheduler/core';
import { updateSettings } from '@/db';
import { t } from '@/i18n';
import { useThemeSettings } from '@/theme';
import { ColorSwatches, Column, FormBlock, FormGroup, Section, Segmented } from '@/ui';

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

  return (
    <Column gap="xl">
      <Section title={t('settings.appearance')}>
        <FormGroup>
          <FormBlock title={t('settings.theme')}>
            <Segmented options={MODES} value={settings.themeMode} onChange={setMode} />
          </FormBlock>
        </FormGroup>
      </Section>

      <Section
        title={t('settings.accentLight')}
        footer="Light and dark each keep their own accent."
      >
        <FormGroup>
          <FormBlock>
            <ColorSwatches
              value={settings.accentLight}
              onChange={setLight}
              scheme="light"
              options={ACCENT_KEYS}
            />
          </FormBlock>
        </FormGroup>
      </Section>

      <Section title={t('settings.accentDark')}>
        <FormGroup>
          <FormBlock>
            <ColorSwatches
              value={settings.accentDark}
              onChange={setDark}
              scheme="dark"
              options={ACCENT_KEYS}
            />
          </FormBlock>
        </FormGroup>
      </Section>
    </Column>
  );
}
