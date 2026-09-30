import Purchases from 'react-native-purchases';
import { purchasesEnabled, useEntitlement } from '@/entitlements';
import { t } from '@/i18n';
import { useTheme } from '@/theme';
import { FormGroup, FormRow, Icon, ProBadge, Section } from '@/ui';
import { redeemCode } from './redeemCode';
import { usePaywall } from './usePaywall';
import { usePurchase } from './usePurchase';

export function SubscriptionSection() {
  const theme = useTheme();
  const { isPro } = useEntitlement();
  const openPaywall = usePaywall();
  const { restore, busy } = usePurchase({ closeOnSuccess: false });
  const store = purchasesEnabled();

  return (
    <Section title={t('premium.subscription')}>
      <FormGroup>
        <FormRow label={t('premium.plan')} detail={isPro ? undefined : t('premium.free')}>
          {isPro ? <ProBadge /> : null}
        </FormRow>
        {isPro ? null : (
          <FormRow label={t('premium.upgrade')} onPress={() => openPaywall()} showChevron>
            <Icon name="crown.fill" size={15} tint={theme.color.accent} effect="bounce" />
          </FormRow>
        )}
        {isPro && store ? (
          <FormRow
            label={t('premium.manage')}
            onPress={() => void Purchases.showManageSubscriptions()}
            showChevron
          />
        ) : null}
        {store ? (
          <FormRow label={t('premium.restore')} disabled={busy} onPress={() => void restore()} />
        ) : null}
        {store ? <FormRow label={t('premium.redeem')} onPress={() => void redeemCode()} /> : null}
      </FormGroup>
    </Section>
  );
}
