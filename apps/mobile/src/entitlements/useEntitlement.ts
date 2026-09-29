import { useContext } from 'react';
import { EntitlementContext, type EntitlementState } from './EntitlementProvider';

export function useEntitlement(): EntitlementState {
  const context = useContext(EntitlementContext);
  if (!context) throw new Error('useEntitlement must be used inside <EntitlementProvider>');
  return context;
}
