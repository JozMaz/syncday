import Storage from 'expo-sqlite/kv-store';

export interface Account {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  /** False for an address typed into the form; Apple and Google vouch for theirs. */
  emailVerified: boolean;
  /** False until the profile step has been through; it gates the app, not sign-in. */
  onboarded: boolean;
  plan: 'free' | 'pro';
}

const ACCOUNT_KEY = 'auth.account';

export async function readAccount(): Promise<Account | null> {
  const raw = await Storage.getItem(ACCOUNT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Account;
  } catch {
    return null;
  }
}

export async function writeAccount(account: Account) {
  await Storage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}

export async function clearAccount() {
  await Storage.removeItem(ACCOUNT_KEY);
}
