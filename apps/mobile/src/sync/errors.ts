export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Per-field complaints from a form endpoint, keyed by field name. */
    readonly fields?: Record<string, string>,
    /** A machine-readable reason, e.g. `member_limit`. */
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * The request never reached the server: no signal, wrong network, server down.
 * The platform's own wording ("fetch failed", "Network request failed") means
 * nothing to the person reading it.
 */
export class OfflineError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'OfflineError';
  }
}

/**
 * Whether a failed token refresh means the session is over, or only that we
 * could not ask. Being offline is not a reason to sign somebody out: the access
 * token lasts fifteen minutes, so treating every failure as a refusal logs
 * people out for opening the app with no signal.
 */
export function sessionIsGone(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export type LimitCode = 'group_limit' | 'member_limit' | 'pro_required';

/** The server refused because the owner's plan has no room: time for the paywall. */
export function isLimitError(error: unknown): error is ApiError & { code: LimitCode } {
  return (
    error instanceof ApiError &&
    error.status === 402 &&
    (error.code === 'group_limit' || error.code === 'member_limit' || error.code === 'pro_required')
  );
}
