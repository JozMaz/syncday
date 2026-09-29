import { useState } from 'react';
import { Alert } from 'react-native';
import { useSyncState } from '@/sync';
import { FormGroup, FormRow, Section } from '@/ui';
import { hasSampleData, removeSampleData, seedSampleData } from './seedSampleData';

/** Development builds only: fills the account with a believable fortnight to try the app on. */
export function DeveloperSection() {
  const { runNow } = useSyncState();
  const [seeded, setSeeded] = useState(hasSampleData);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      setSeeded(hasSampleData());
      await runNow();
    } catch (error) {
      Alert.alert('Sample data', error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  if (!__DEV__) return null;

  return (
    <Section title="Developer" footer="A busy week across your own plans and three groups, two weeks of history and habits with streaks.">
      <FormGroup>
        {seeded ? (
          <FormRow label="Remove sample data" destructive disabled={busy} onPress={() => void run(removeSampleData)} />
        ) : (
          <FormRow label="Load sample data" disabled={busy} onPress={() => void run(seedSampleData)} />
        )}
      </FormGroup>
    </Section>
  );
}
