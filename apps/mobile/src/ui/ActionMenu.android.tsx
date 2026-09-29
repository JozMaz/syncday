import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ActionMenuProviderProps, ActionMenuRequest, ShowActionMenu } from './ActionMenu.types';
import { ActionSheet } from './ActionSheet';

const ActionMenuContext = createContext<ShowActionMenu>(() => undefined);

/** Holds the one menu that can be open at a time and draws it as a bottom sheet. */
export function ActionMenuProvider({ children }: ActionMenuProviderProps) {
  const [request, setRequest] = useState<ActionMenuRequest | null>(null);
  const show = useCallback<ShowActionMenu>((next) => setRequest(next), []);
  const value = useMemo(() => show, [show]);

  return (
    <ActionMenuContext.Provider value={value}>
      {children}
      {request ? <ActionSheet request={request} onClose={() => setRequest(null)} /> : null}
    </ActionMenuContext.Provider>
  );
}

export function useActionMenu(): ShowActionMenu {
  return useContext(ActionMenuContext);
}
