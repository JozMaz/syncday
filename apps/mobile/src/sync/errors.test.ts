import { describe, expect, it } from 'vitest';
import { ApiError, isLimitError, OfflineError, sessionIsGone } from './errors';

describe('sessionIsGone', () => {
  it('is true when the server refuses the refresh token', () => {
    expect(sessionIsGone(new ApiError(401, 'Unknown refresh token'))).toBe(true);
  });

  it('is false when the server is merely unhappy', () => {
    expect(sessionIsGone(new ApiError(500, 'Internal error'))).toBe(false);
    expect(sessionIsGone(new ApiError(429, 'Slow down'))).toBe(false);
  });

  it('is false when the request never arrived', () => {
    // The usual shape of an offline fetch, which must not end the session.
    expect(sessionIsGone(new TypeError('Network request failed'))).toBe(false);
    expect(sessionIsGone(new OfflineError('Offline', new TypeError('fetch failed')))).toBe(false);
    expect(sessionIsGone(undefined)).toBe(false);
  });
});

describe('ApiError', () => {
  it('carries field complaints from a form endpoint', () => {
    const error = new ApiError(400, 'Some details need fixing', { email: 'Required' });
    expect(error.fields).toEqual({ email: 'Required' });
  });
});

describe('isLimitError', () => {
  it('spots a plan limit by its code', () => {
    expect(isLimitError(new ApiError(402, 'Full', undefined, 'member_limit'))).toBe(true);
    expect(isLimitError(new ApiError(402, 'Pay', undefined, 'other'))).toBe(false);
    expect(isLimitError(new ApiError(409, 'Taken', undefined, 'member_limit'))).toBe(false);
    expect(isLimitError(new Error('nope'))).toBe(false);
  });
});
