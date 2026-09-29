import type { PremiumFeature } from '@scheduler/core';
import type { ReactNode } from 'react';
import { useEntitlement } from '@/entitlements';
import { LockedRow } from './LockedRow';

interface Props {
  feature: PremiumFeature;
  /** Shown instead of the children on the free plan; a locked row by default. */
  fallback?: ReactNode;
  label?: string;
  children: ReactNode;
}

export function PremiumGate({ feature, fallback, label, children }: Props) {
  const { can } = useEntitlement();
  if (can(feature)) return children;
  return fallback ?? (label ? <LockedRow feature={feature} label={label} /> : null);
}
