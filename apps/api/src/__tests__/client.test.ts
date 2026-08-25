import { describe, expect, it } from 'vitest';
import { createDb, isNeonUrl, shouldReuseClient } from '../db/client';

const LOCAL = 'postgres://postgres@localhost:55432/scheduler_test';
const NEON = 'postgres://user:pw@ep-cool-name-123.eu-central-1.aws.neon.tech/main';

describe('isNeonUrl', () => {
  it('recognises a Neon host', () => {
    expect(isNeonUrl(NEON)).toBe(true);
  });

  it('leaves a plain Postgres alone', () => {
    expect(isNeonUrl(LOCAL)).toBe(false);
  });
});

describe('shouldReuseClient', () => {
  it('reuses outside a Worker, where a pool per call exhausts the server', () => {
    expect(shouldReuseClient(LOCAL, false)).toBe(true);
    expect(shouldReuseClient(NEON, false)).toBe(true);
  });

  it('never reuses a socket-holding client inside a Worker', () => {
    // Reusing one fails every second request with "Cannot perform I/O on
    // behalf of a different request".
    expect(shouldReuseClient(LOCAL, true)).toBe(false);
  });

  it('still reuses Neon inside a Worker, since its driver holds no socket', () => {
    expect(shouldReuseClient(NEON, true)).toBe(true);
  });
});

describe('createDb', () => {
  it('hands back the same client for the same url outside a Worker', () => {
    expect(createDb(LOCAL)).toBe(createDb(LOCAL));
  });

  it('keeps separate clients per url', () => {
    expect(createDb(LOCAL)).not.toBe(createDb(NEON));
  });
});
