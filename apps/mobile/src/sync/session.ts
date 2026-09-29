import type { AccountType, ColorKey, Profile } from '@scheduler/core';
import Storage from 'expo-sqlite/kv-store';

export interface Account {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  /** Their disc colour behind the initials, when there is no picture. */
  color: ColorKey;
  /** False for an address typed into the form; Apple and Google vouch for theirs. */
  emailVerified: boolean;
  /** False until the profile step has been through; it gates the app, not sign-in. */
  onboarded: boolean;
  plan: 'free' | 'pro';
  /** Null until they have said how they will use the app. */
  accountType: AccountType | null;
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

/** The signed-in account seen as a profile, so it draws like anybody else's. */
export function accountProfile(account: Account): Profile {
  return {
    id: account.id,
    email: account.email,
    firstName: account.firstName,
    lastName: account.lastName,
    avatarUrl: account.avatarUrl,
    color: account.color,
    updatedAt: '',
  };
}
