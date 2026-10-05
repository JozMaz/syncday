export interface Env {
  DATABASE_URL: string;
  JWT_SECRET: string;
  /** Bundle ids Sign in with Apple tokens may be issued for, comma-separated. */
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
  /** Cloudflare Access team domain in front of the admin, e.g. `dayo.cloudflareaccess.com`. */
  ACCESS_TEAM_DOMAIN?: string;
  /** The Access application's AUD tag; the admin API refuses everything without it. */
  ACCESS_AUD?: string;
  /** Local development only: `1` lets the admin API run without Access in front. */
  ACCESS_DEV_BYPASS?: string;
  /** Local development only: who the admin is while Access is bypassed. */
  ACCESS_DEV_EMAIL?: string;
  /** Optional: RevenueCat API v2 key and project id, for revenue figures in the admin. */
  REVENUECAT_V2_KEY?: string;
  REVENUECAT_PROJECT_ID?: string;
  /** Optional: an APNs auth key (.p8 contents). Without it, and the two ids, push is off. */
  APNS_KEY?: string;
  /** The key's id, shown next to it in the Apple Developer account. */
  APNS_KEY_ID?: string;
  /** The Apple Developer team id. */
  APNS_TEAM_ID?: string;
  /** The app's bundle id; defaults to com.josh.Syncday. */
  APNS_TOPIC?: string;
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
