import type { PremiumFeature } from '@scheduler/core';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEntitlement } from '@/entitlements';
import { useSession } from '@/sync';
import { t } from '@/i18n';
import { headerButton } from '@/navigation/headerItems';
import { Column, FormScreen, Text } from '@/ui';
import { BenefitRow } from './BenefitRow';
import { benefitsFor } from './benefits';
import { PaywallHero } from './PaywallHero';
import { PurchaseSection } from './PurchaseSection';

export function PaywallScreen() {
  const router = useRouter();
  const { feature } = useLocalSearchParams<{ feature?: PremiumFeature }>();
  const { isPro } = useEntitlement();
  const accountType = useSession().account?.accountType ?? null;

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          unstable_headerLeftItems: () => [
            headerButton({ label: t('common.close'), sf: 'xmark', onPress: () => router.back() }),
          ],
        }}
      />

      <FormScreen>
        <PaywallHero accountType={accountType} />

        <Column gap="lg">
          {benefitsFor(accountType, feature).map((benefit, index) => (
            <BenefitRow key={benefit.feature} benefit={benefit} index={index} />
          ))}
        </Column>

        {isPro ? (
          <Text variant="headline" color="accent" align="center">
            {t('premium.active')}
          </Text>
        ) : (
          <PurchaseSection />
        )}
      </FormScreen>
    </>
  );
}
