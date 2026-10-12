import type { UserRow } from '../db/schema';
import type { Env } from '../lib/env';
import { canTalkToApple, redeemAppleCode, revokeAppleToken } from './appleAccount';
import { verifyPassword } from './password';

export interface Reauthentication {
  password?: string;
  appleAuthorizationCode?: string;
}

/**
 * Whether the request proves its sender is the account's owner right now. A
 * password account answers with its password; an Apple account with a code
 * from signing in with Apple again, which is checked with Apple and, when the
 * account is going away, used to revoke the app's access. Without a Sign in
 * with Apple key the code cannot be checked, so it is taken as given.
 */
export async function confirmIdentity(
  env: Env,
  user: UserRow,
  proof: Reauthentication,
  { revokeApple = true }: { revokeApple?: boolean } = {},
): Promise<boolean> {
  if (proof.password !== undefined && user.passwordHash) {
    return verifyPassword(proof.password, user.passwordHash, env.PASSWORD_PEPPER);
  }

  if (proof.appleAuthorizationCode && user.appleSub) {
    if (!canTalkToApple(env)) return true;
    const redeemed = await redeemAppleCode(env, proof.appleAuthorizationCode).catch(() => null);
    if (!redeemed || redeemed.subject !== user.appleSub) return false;
    if (revokeApple && redeemed.refreshToken) {
      await revokeAppleToken(env, redeemed.refreshToken).catch(() => undefined);
    }
    return true;
  }

  // An account with neither a password nor Apple (only ever made by tests or by
  // the retired Google sign-in) has nothing to ask for.
  return !user.passwordHash && !user.appleSub;
}
