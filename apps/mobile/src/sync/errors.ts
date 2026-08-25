export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Per-field complaints from a form endpoint, keyed by field name. */
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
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
