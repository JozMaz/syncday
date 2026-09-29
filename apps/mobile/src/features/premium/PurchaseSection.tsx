import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform } from 'react-native';
import { purchasesEnabled } from '@/entitlements';
import { t } from '@/i18n';
import { Column, FilledButton, Pressable, Text } from '@/ui';
import { PlanOption } from './PlanOption';
import { yearlySaving } from './planCopy';
import { usePlans } from './usePlans';
import { usePurchase } from './usePurchase';

export function PurchaseSection() {
  const { packages, loading, error } = usePlans();
  const { busy, buy, restore } = usePurchase();
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!selected && packages[0]) setSelected(packages[0].identifier);
  }, [packages, selected]);

  if (!purchasesEnabled()) {
    return <FilledButton label={t('premium.comingSoon')} disabled onPress={() => undefined} />;
  }
  if (loading) return <ActivityIndicator />;
  if (error || packages.length === 0) {
    return (
      <Text variant="caption" color="secondary" align="center">
        {error ?? t('premium.unavailable')}
      </Text>
    );
  }

  const saving = yearlySaving(packages);
  const chosen = packages.find((pkg) => pkg.identifier === selected) ?? packages[0]!;

  return (
    <Column gap="md">
      {packages.map((pkg) => (
        <PlanOption
          key={pkg.identifier}
          pkg={pkg}
          selected={pkg.identifier === chosen.identifier}
          saving={pkg.packageType === 'ANNUAL' ? saving : null}
          onSelect={() => setSelected(pkg.identifier)}
        />
      ))}

      <FilledButton label={t('premium.continue')} busy={busy} onPress={() => void buy(chosen)} />

      <Pressable haptic="selection" onPress={() => void restore()} disabled={busy}>
        <Text variant="callout" color="accent" align="center">
          {t('premium.restore')}
        </Text>
      </Pressable>

      <Text variant="caption" color="tertiary" align="center">
        {t(Platform.OS === 'android' ? 'premium.termsPlay' : 'premium.terms')}
      </Text>
    </Column>
  );
}
