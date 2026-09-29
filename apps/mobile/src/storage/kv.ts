import Storage from 'expo-sqlite/kv-store';

/**
 * Synchronous kv access that never throws. The store shares the database with
 * migrations and sync, and a read landing while either holds the lock fails
 * with "database is locked"; for these small preferences a miss is harmless.
 */
export const kv = {
  get(key: string): string | null {
    try {
      return Storage.getItemSync(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      Storage.setItemSync(key, value);
    } catch {
      // Lost this time; the next write gets it through.
    }
  },
  remove(key: string) {
    try {
      Storage.removeItemSync(key);
    } catch {
      // As above.
    }
  },
};
