import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { t } from '@/i18n';
import { useTheme } from '@/theme';

export const unstable_settings = {
  anchor: '(today)',
  initialRouteName: '(today)',
};

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <NativeTabs minimizeBehavior="onScrollDown" tintColor={theme.color.accent}>
      <NativeTabs.Trigger name="(today)">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'calendar.day.timeline.left', selected: 'calendar.day.timeline.left' }}
          md="today"
        />
        <NativeTabs.Trigger.Label>{t('tabs.today')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(activities)">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'square.grid.2x2', selected: 'square.grid.2x2.fill' }}
          md="grid_view"
        />
        <NativeTabs.Trigger.Label>{t('tabs.activities')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(insights)">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }}
          md="bar_chart"
        />
        <NativeTabs.Trigger.Label>{t('tabs.insights')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="(settings)">
        <NativeTabs.Trigger.Icon
          sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
          md="settings"
        />
        <NativeTabs.Trigger.Label>{t('tabs.settings')}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
