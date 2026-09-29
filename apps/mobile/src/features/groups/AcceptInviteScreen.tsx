import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { t } from '@/i18n';
import { acceptInviteToken, isLimitError, useSyncState } from '@/sync';
import { useTheme } from '@/theme';
import { Column, FormGroup, FormRow, FormScreen, Text } from '@/ui';

type Status = 'joining' | 'joined' | 'failed';

/**
 * Where a shared invite link lands. The auth gate has already run by the time
 * this renders, so there is always an account to join with.
 */
export function AcceptInviteScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { token } = useLocalSearchParams<{ token: string }>();
  const { runNow } = useSyncState();

  const [status, setStatus] = useState<Status>('joining');
  const [groupName, setGroupName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const invite = await acceptInviteToken(token);
        setGroupName(invite.groupName);
        await runNow();
        setStatus('joined');
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        setError(isLimitError(cause) ? t('groups.groupFull') : message);
        setStatus('failed');
      }
    })();
  }, [token, runNow]);

  return (
    <>
      <Stack.Screen options={{ title: t('groups.inviteScreenTitle') }} />

      <FormScreen>
        <Column gap="lg">
          <Text variant="body">
            {status === 'joining'
              ? t('groups.joining')
              : status === 'joined'
                ? t('groups.joined', { group: groupName ?? '' })
                : t('groups.joinFailed')}
          </Text>

          {error ? (
            <Text variant="caption" tint={theme.color.danger}>
              {error}
            </Text>
          ) : null}

          {status !== 'joining' ? (
            <FormGroup>
              <FormRow label={t('common.done')} onPress={() => router.replace('/')} />
            </FormGroup>
          ) : null}
        </Column>
      </FormScreen>
    </>
  );
}
