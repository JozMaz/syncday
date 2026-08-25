import Storage from 'expo-sqlite/kv-store';

const CURSOR_KEY = 'sync.cursor';

export async function readCursor(): Promise<string | null> {
  return Storage.getItem(CURSOR_KEY);
}

export async function writeCursor(cursor: string) {
  await Storage.setItem(CURSOR_KEY, cursor);
}

/** Forces the next pull to fetch everything, e.g. after signing in. */
export async function resetCursor() {
  await Storage.removeItem(CURSOR_KEY);
}
