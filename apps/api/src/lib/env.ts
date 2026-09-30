export interface Env {
  DATABASE_URL: string;
  JWT_SECRET: string;
  APPLE_CLIENT_ID: string;
  GOOGLE_CLIENT_IDS: string;
  /** Optional: without it invitations are delivered by share link alone. */
  RESEND_API_KEY?: string;
  /** Sender address; must be on a domain verified in Resend. */
  INVITE_FROM_EMAIL?: string;
  /** Deep-link scheme the invite links are built with. */
  INVITE_LINK_SCHEME?: string;
  /** The Authorization header RevenueCat sends with each webhook. */
  REVENUECAT_WEBHOOK_AUTH?: string;
  /** Secret API key, used to read a subscriber's entitlements back. */
  REVENUECAT_SECRET_KEY?: string;
  /** Optional: only needed once enhanced push security is switched on in Expo. */
  EXPO_ACCESS_TOKEN?: string;
  /** Profile photos. Objects are keyed randomly, never by user id. */
  AVATARS: R2Bucket;
}

export interface AuthedUser {
  id: string;
  plan: 'free' | 'pro';
}

export interface AppBindings {
  Bindings: Env;
  Variables: {
    user: AuthedUser;
  };
}
