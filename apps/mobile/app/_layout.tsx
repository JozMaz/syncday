import { Stack } from 'expo-router';
import { modalOptions } from '@/navigation/modal';
import { AppProviders } from '@/providers/AppProviders';
import { useTheme } from '@/theme';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AppStack() {
  const modal = modalOptions(useTheme());

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="event/new" options={modal} />
      <Stack.Screen name="event/[id]/index" options={modal} />
      <Stack.Screen name="event/[id]/edit" options={modal} />
      <Stack.Screen name="activity/[id]" options={modal} />
      <Stack.Screen name="activity/new" options={modal} />
      <Stack.Screen name="invite/[token]" options={modal} />
      <Stack.Screen name="reset/[token]" options={modal} />
      <Stack.Screen name="verify/[token]" options={modal} />
      <Stack.Screen name="paywall" options={modal} />
      <Stack.Screen name="habit/new" options={modal} />
      <Stack.Screen name="habit/[id]" options={modal} />
      <Stack.Screen name="plan/fill" options={modal} />
      <Stack.Screen name="focus" options={modal} />
      <Stack.Screen name="account-type" options={modal} />
      <Stack.Screen name="team/[id]" options={modal} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <AppStack />
    </AppProviders>
  );
}
