import { ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DatabaseGate } from '@/db/DatabaseGate';
import { EntitlementProvider, useEntitlement } from '@/entitlements';
import { useAnnouncementAlerts } from '@/features/club';
import { AuthGate } from '@/features/onboarding';
import { useSettings } from '@/hooks';
import { useNotificationSync, usePushNotifications } from '@/notifications';
import { SessionProvider, SyncProvider } from '@/sync';
import { ActionMenuProvider } from '@/ui';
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
  usePushNotifications();
  useWidgetSync();
  useAnnouncementAlerts();
  return null;
}

/**
 * The sign-in screen needs the theme, so the gate sits inside it; sync and the
 * background jobs sit inside the gate, since none of them have anything to do
 * until there is an account.
 */
function SettingsBoundTheme({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const { plan } = useEntitlement();

  return (
    <ThemeProvider settings={settings} plan={plan}>
      <ThemedShell>
        <ActionMenuProvider>
          <AuthGate>
            <SyncProvider>
              <BackgroundWork />
              {children}
            </SyncProvider>
          </AuthGate>
        </ActionMenuProvider>
      </ThemedShell>
    </ThemeProvider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <DatabaseGate fallback={<BootScreen />}>
            <SessionProvider>
              <EntitlementProvider>
                <SettingsBoundTheme>{children}</SettingsBoundTheme>
              </EntitlementProvider>
            </SessionProvider>
          </DatabaseGate>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
