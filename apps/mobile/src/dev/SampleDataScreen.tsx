import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSyncState } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Text } from '@/ui';
import { hasSampleData, removeSampleData, seedSampleData } from './seedSampleData';

/**
 * `scheduler://dev/sample-data` loads the sample data in a development build,
 * so it can be triggered on a connected phone from the command line;
 * `?reset=1` replaces sample data loaded earlier.
 */
export function SampleDataScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { runNow } = useSyncState();
  const { reset } = useLocalSearchParams<{ reset?: string }>();
  const [message, setMessage] = useState('Loading sample data…');
  // Sync state changes while seeding re-render this screen; it must seed once.
  const started = useRef(false);

  useEffect(() => {
    if (!__DEV__) return router.replace('/');
    if (started.current) return;
    started.current = true;
    if (hasSampleData() && reset !== '1') {
      setMessage('Sample data is already loaded.');
      return;
    }
    removeSampleData()
      .then(seedSampleData)
      .then(runNow)
      .then(() => router.replace('/'))
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : String(error)));
  }, [router, runNow, reset]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.color.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Column gap="md" align="center">
        <ActivityIndicator />
        <Text variant="body" color="secondary">
          {message}
        </Text>
      </Column>
    </View>
  );
}
