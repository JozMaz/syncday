import { ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DatabaseGate } from '@/db/DatabaseGate';
import { AuthGate } from '@/features/onboarding';
import { useSettings } from '@/hooks';
import { useNotificationSync } from '@/notifications';
import { SessionProvider, SyncProvider } from '@/sync';
import { useWidgetSync } from '@/widgets';
import { ThemeProvider, toNavigationTheme, useTheme } from '@/theme';
import { BootScreen } from './BootScreen';

function ThemedShell({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <NavigationThemeProvider value={toNavigationTheme(theme)}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </NavigationThemeProvider>
  );
}

function BackgroundWork() {
  useNotificationSync();
  useWidgetSync();
  return null;
}

/**
 * The sign-in screen needs the theme, so the gate sits inside it; sync and the
 * background jobs sit inside the gate, since none of them have anything to do
 * until there is an account.
 */
function SettingsBoundTheme({ children }: { children: ReactNode }) {
  const settings = useSettings();

  return (
    <ThemeProvider settings={settings}>
      <ThemedShell>
        <AuthGate>
          <SyncProvider>
            <BackgroundWork />
            {children}
          </SyncProvider>
        </AuthGate>
      </ThemedShell>
    </ThemeProvider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <DatabaseGate fallback={<BootScreen />}>
          <SessionProvider>
            <SettingsBoundTheme>{children}</SettingsBoundTheme>
          </SessionProvider>
        </DatabaseGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
