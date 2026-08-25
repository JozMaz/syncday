import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { t } from '@/i18n';
import { useSession, verifyEmail } from '@/sync';
import { useTheme } from '@/theme';
import { Column, FilledButton, FormScreen, Text } from '@/ui';

type State = 'working' | 'done' | 'failed';

/** Reached from a link in an email; needs no session, like the reset screen. */
export function VerifyEmailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token: string }>();
  const { account, adopt } = useSession();

  const [state, setState] = useState<State>('working');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const updated = await verifyEmail(token);
        // Only if it is this device's account; the link may be opened anywhere.
        if (account?.id === updated.id) adopt(updated);
        setState('done');
      } catch (cause) {
        setMessage(cause instanceof Error ? cause.message : String(cause));
        setState('failed');
      }
    })();
    // Deliberately once per token: re-running would spend a link already spent.
  }, [token]);

  return (
    <>
      <Stack.Screen options={{ title: t('auth.verifyTitle') }} />

      <FormScreen>
        <Column gap="lg">
          <Text variant="body">
            {state === 'working'
              ? t('auth.verifyWorking')
              : state === 'done'
                ? t('auth.verifyDone')
                : t('auth.verifyFailed')}
          </Text>

          {message ? (
            <Text variant="caption" tint={theme.color.danger}>
              {message}
            </Text>
          ) : null}

          {state !== 'working' ? (
            <FilledButton label={t('common.done')} onPress={() => router.replace('/')} />
          ) : null}
        </Column>
      </FormScreen>
    </>
  );
}
