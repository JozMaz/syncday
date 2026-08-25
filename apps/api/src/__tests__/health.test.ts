import { describe, expect, it } from 'vitest';
import app from '../index';
import { rowsOf } from '../lib/health';

const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://postgres@localhost:55432/scheduler_test';

const base = {
  JWT_SECRET: 'test-secret',
  APPLE_CLIENT_ID: 'com.josh.scheduler',
  GOOGLE_CLIENT_IDS: 'test-google',
};

const health = async (env: Record<string, string | undefined>) => {
  const response = await app.request('/v1/health', {}, env);
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
};

describe('health', () => {
  it('reports the database as reachable when it is', async () => {
    const { status, body } = await health({ ...base, DATABASE_URL });
    expect(status).toBe(200);
    expect(body).toMatchObject({ ok: true, database: 'ok', schema: 'ready' });
  });

  it('says so plainly when no database is configured', async () => {
    const { body } = await health({ ...base, DATABASE_URL: undefined });
    expect(body).toMatchObject({ ok: true, database: 'unconfigured', schema: 'unknown' });
  });

  it('stays up and reports unreachable rather than failing', async () => {
    const { status, body } = await health({
      ...base,
      DATABASE_URL: 'postgres://postgres@127.0.0.1:1/nothing-here',
    });
    expect(status).toBe(200);
    expect(body).toMatchObject({ database: 'unreachable' });
  });

  it('spots a reachable database that has never been migrated', async () => {
    const empty =
      process.env.TEST_EMPTY_DATABASE_URL ?? 'postgres://postgres@localhost:55432/emptydb';
    const { body } = await health({ ...base, DATABASE_URL: empty });
    expect(body).toMatchObject({ database: 'ok', schema: 'missing' });
  });

  it('leaks nothing about why it is unreachable', async () => {
    const { body } = await health({
      ...base,
      DATABASE_URL: 'postgres://secret-user:hunter2@db.internal:5432/prod',
    });
    expect(JSON.stringify(body)).not.toContain('hunter2');
    expect(JSON.stringify(body)).not.toContain('db.internal');
  });
});

describe('rowsOf', () => {
  it('reads the array postgres-js returns', () => {
    expect(rowsOf<{ ready: boolean }>([{ ready: true }])).toEqual([{ ready: true }]);
  });

  it('reads the object the Neon HTTP driver returns', () => {
    expect(rowsOf<{ ready: boolean }>({ rows: [{ ready: true }], rowCount: 1 })).toEqual([
      { ready: true },
    ]);
  });

  it('treats anything else as no rows rather than throwing', () => {
    expect(rowsOf(null)).toEqual([]);
    expect(rowsOf(undefined)).toEqual([]);
    expect(rowsOf({})).toEqual([]);
    expect(rowsOf({ rows: 'nonsense' })).toEqual([]);
  });
});
