import { resolveScope, scopeTarget, type Scope } from '@scheduler/core';
import { kv } from '@/storage/kv';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useGroups } from '@/hooks';

const KEY = 'today.scope';

interface ScopeValue {
  scope: Scope;
  setScope: (scope: Scope) => void;
  /** Where a new event made from here goes: the group, if the viewer may add to it. */
  target: string | null;
}

const ScopeContext = createContext<ScopeValue | null>(null);

export function ScopeProvider({ children }: { children: ReactNode }) {
  const { groups, writable } = useGroups();
  const [stored, setStored] = useState(() => kv.get(KEY));

  const value = useMemo<ScopeValue>(() => {
    const scope = resolveScope(stored, groups.map((summary) => summary.group.id));
    const group = scopeTarget(scope);
    return {
      scope,
      setScope: (next) => {
        kv.set(KEY, next);
        setStored(next);
      },
      target: group && writable.some((summary) => summary.group.id === group) ? group : null,
    };
  }, [stored, groups, writable]);

  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}

export function useScope(): ScopeValue {
  const context = useContext(ScopeContext);
  if (!context) throw new Error('useScope must be used inside <ScopeProvider>');
  return context;
}
