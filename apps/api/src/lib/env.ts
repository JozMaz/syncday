import type { ReminderQueue } from '../reminders/ReminderQueue';

export interface Env {
  DATABASE_URL: string;
  JWT_SECRET: string;
  /** Bundle ids Sign in with Apple tokens may be issued for, comma-separated. */
  APPLE_CLIENT_ID: string;
  /**
   * Optional: a Sign in with Apple key (.p8 contents) and its id. With them the
   * server can revoke a person's Apple authorization when they delete their
   * account, and check the fresh authorization the app sends for it.
   */
  APPLE_SIGNIN_KEY?: string;
  APPLE_SIGNIN_KEY_ID?: string;
  /** The Apple Developer team id; falls back to APNS_TEAM_ID. */
  APPLE_TEAM_ID?: string;
  /**
   * Optional but recommended: a long random secret mixed into every password
   * hash, so a copy of the database alone is not enough to crack them.
   */
  PASSWORD_PEPPER?: string;
  /** Optional: without it invitations are delivered by share link alone. */
  RESEND_API_KEY?: string;
  /** Sender address; must be on a domain verified in Resend. */
  INVITE_FROM_EMAIL?: string;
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
  /** Optional: where a message sent from the app's Settings is mailed, replying to its sender. */
  FEEDBACK_EMAIL?: string;
  /** Optional: an APNs auth key (.p8 contents). Without it, and the two ids, push is off. */
  APNS_KEY?: string;
  /** The key's id, shown next to it in the Apple Developer account. */
  APNS_KEY_ID?: string;
  /** The Apple Developer team id. */
  APNS_TEAM_ID?: string;
  /** The app's bundle id; defaults to com.josh.Syncday. */
  APNS_TOPIC?: string;
  /** One queue of upcoming reminders per device. Absent in tests unless one is passed in. */
  REMINDERS?: DurableObjectNamespace<ReminderQueue>;
  /** Profile photos. Objects are keyed randomly, never by user id. */
  AVATARS: R2Bucket;
  /** Rate limiting bindings (wrangler.jsonc). Absent in tests, where nothing is limited. */
  API_LIMITER?: RateLimit;
  AUTH_LIMITER?: RateLimit;
  LOGIN_LIMITER?: RateLimit;
  UPLOAD_LIMITER?: RateLimit;
  INVITE_LIMITER?: RateLimit;
  PLAN_LIMITER?: RateLimit;
  FEEDBACK_LIMITER?: RateLimit;
}

export interface AuthedUser {
  id: string;
}

export interface AppBindings {
  Bindings: Env;
  Variables: {
    user: AuthedUser;
  };
}
