import { newId } from '@scheduler/core';

export const nowIso = () => new Date().toISOString();

/** Stamps a freshly created row so the sync engine picks it up. */
export function created<T extends object>(values: T) {
  const timestamp = nowIso();
  return {
    ...values,
    id: 'id' in values && values.id ? (values.id as string) : newId(),
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    syncStatus: 'pending' as const,
  };
}

export function touched<T extends object>(values: T) {
  return { ...values, updatedAt: nowIso(), syncStatus: 'pending' as const };
}

export function tombstoned() {
  const timestamp = nowIso();
  return { deletedAt: timestamp, updatedAt: timestamp, syncStatus: 'pending' as const };
}
