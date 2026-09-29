import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSyncState } from '@/sync';
import { useTheme } from '@/theme';
import { Column, Text } from '@/ui';
import { hasSampleData, seedSampleData } from './seedSampleData';

/**
 * `scheduler://dev/sample-data` loads the sample data in a development build,
 * so it can be triggered on a connected phone from the command line.
 */
export function SampleDataScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { runNow } = useSyncState();
  const [message, setMessage] = useState('Loading sample data…');

  useEffect(() => {
    if (!__DEV__) return router.replace('/');
    if (hasSampleData()) {
      setMessage('Sample data is already loaded.');
      return;
    }
    seedSampleData()
      .then(runNow)
      .then(() => router.replace('/'))
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : String(error)));
  }, [router, runNow]);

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
