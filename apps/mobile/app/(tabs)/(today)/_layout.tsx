import { Stack, useRouter } from 'expo-router';
import {
  EventPreviewProvider,
  ScopeProvider,
  SelectedDateProvider,
  useScope,
  useSelectedDate,
} from '@/features/today';
import { headerButton } from '@/navigation/headerItems';
import { useTheme } from '@/theme';
import { t } from '@/i18n';

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function TodayStack() {
  const theme = useTheme();
  const router = useRouter();
  const { date, isToday, shift, goToToday } = useSelectedDate();
  const { target } = useScope();
  const value = new Date(`${date}T00:00:00Z`);

  return (
    <Stack
      screenOptions={{
        title: isToday ? t('today.title') : `${WEEKDAY.format(value)}, ${SHORT.format(value)}`,
        headerLargeTitleEnabled: true,
        headerTransparent: true,
        unstable_headerLeftItems: () =>
          isToday
            ? []
            : [
                headerButton({
                  label: t('today.jumpToToday'),
                  sf: 'arrow.uturn.left',
                  tintColor: theme.color.accent,
                  onPress: goToToday,
                }),
              ],
        unstable_headerRightItems: () => [
          headerButton({
            label: 'Previous day',
            sf: 'chevron.left',
            standalone: false,
            onPress: () => shift(-1),
          }),
          headerButton({
            label: 'Next day',
            sf: 'chevron.right',
            standalone: false,
            onPress: () => shift(1),
          }),
          headerButton({
            label: 'New event',
            sf: 'plus',
            variant: 'prominent',
            standalone: false,
            onPress: () =>
              router.push({
                pathname: '/event/new',
                params: target ? { date, groupId: target } : { date },
              }),
          }),
        ],
      }}
    />
  );
}

export default function TodayLayout() {
  return (
    <SelectedDateProvider>
      <ScopeProvider>
        <EventPreviewProvider>
          <TodayStack />
        </EventPreviewProvider>
      </ScopeProvider>
    </SelectedDateProvider>
  );
}
