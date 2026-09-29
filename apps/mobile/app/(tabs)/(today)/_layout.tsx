import { Stack } from 'expo-router';
import {
  EventPreviewProvider,
  ScopeProvider,
  SelectedDateProvider,
  useNewEvent,
  useSelectedDate,
} from '@/features/today';
import { t } from '@/i18n';
import { headerActions } from '@/navigation/headerActions';
import { LARGE_TITLE, tabStackOptions } from '@/navigation/stackOptions';
import { useTheme } from '@/theme';

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function TodayStack() {
  const theme = useTheme();
  const { date, isToday, shift, goToToday } = useSelectedDate();
  const newEvent = useNewEvent();
  const value = new Date(`${date}T00:00:00Z`);

  return (
    <Stack
      screenOptions={{
        title: isToday ? t('today.title') : `${WEEKDAY.format(value)}, ${SHORT.format(value)}`,
        ...tabStackOptions(theme),
        ...LARGE_TITLE,
        ...headerActions({
          left: isToday
            ? []
            : [
                {
                  label: t('today.jumpToToday'),
                  sf: 'arrow.uturn.left',
                  tintColor: theme.color.accent,
                  onPress: goToToday,
                },
              ],
          right: [
            { label: 'Previous day', sf: 'chevron.left', standalone: false, onPress: () => shift(-1) },
            { label: 'Next day', sf: 'chevron.right', standalone: false, onPress: () => shift(1) },
            {
              label: t('today.newEvent'),
              sf: 'plus',
              variant: 'prominent',
              standalone: false,
              floating: true,
              onPress: newEvent,
            },
          ],
        }),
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
