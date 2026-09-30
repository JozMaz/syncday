import { Stack, useRouter } from 'expo-router';
import { PremiumGate, usePaywall } from '@/features/premium';
import { t } from '@/i18n';
import { headerActions } from '@/navigation/headerActions';
import { FilledButton, FormScreen } from '@/ui';
import { FocusRunning } from './FocusRunning';
import { FocusStart } from './FocusStart';
import { useFocusEndsAt } from './useFocusEndsAt';
import { useFocusMeta } from './useFocusMeta';
import { useFocusSession } from './useFocusSession';

export function FocusScreen() {
  const router = useRouter();
  const meta = useFocusMeta();
  const endsAt = useFocusEndsAt();
  const focus = useFocusSession();
  const openPaywall = usePaywall();

  return (
    <>
      <Stack.Screen
        options={{
          title: t('focus.title'),
          ...headerActions({
            left: [{ label: t('common.close'), sf: 'chevron.down', onPress: () => router.back() }],
          }),
        }}
      />
      <FormScreen>
        <PremiumGate
          feature="focus"
          fallback={
            <FilledButton label={t('premium.upgrade')} onPress={() => openPaywall('focus')} />
          }
        >
          {focus.session ? (
            <FocusRunning
              session={focus.session}
              onPause={focus.pause}
              onResume={focus.resume}
              onSkip={focus.skip}
              onStop={focus.stop}
              onTick={focus.catchUp}
            />
          ) : (
            <FocusStart meta={meta} endsAt={endsAt} onStart={(config) => focus.start(meta, config)} />
          )}
        </PremiumGate>
      </FormScreen>
    </>
  );
}
