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
      <Stack.Screen name="profile" options={modal} />
      <Stack.Screen name="group/new" options={modal} />
      <Stack.Screen name="group/[id]" options={modal} />
      <Stack.Screen name="invite/[token]" options={modal} />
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
