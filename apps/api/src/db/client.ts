import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

/**
 * Neon's HTTP driver is the only one that works on Workers, but it cannot talk
 * to a plain Postgres. Local development and tests use a normal connection, so
 * the driver follows the URL rather than the environment.
 */
export function isNeonUrl(url: string): boolean {
  return /\.neon\.tech|neon\.build/.test(url);
}

const inWorkers =
  typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers';

/**
 * A postgres-js client owns a socket, and a Worker may not touch an I/O object
 * that another request created — reusing one fails every second request with
 * "Cannot perform I/O on behalf of a different request". Outside a Worker the
 * opposite is true: building a client per call opens a pool each time and runs
 * the server out of connections, which is what the test suite does.
 */
export function shouldReuseClient(databaseUrl: string, workers = inWorkers): boolean {
  return !workers || isNeonUrl(databaseUrl);
}

const clients = new Map<string, PostgresDatabase>();

function build(databaseUrl: string, reused: boolean): PostgresDatabase {
  if (isNeonUrl(databaseUrl)) {
    return drizzleNeon(neon(databaseUrl), { schema }) as unknown as PostgresDatabase;
  }
  return drizzlePostgres(postgres(databaseUrl, { max: reused ? 10 : 1 }), { schema });
}

export function createDb(databaseUrl: string): PostgresDatabase {
  const reuse = shouldReuseClient(databaseUrl);
  if (!reuse) return build(databaseUrl, false);

  const existing = clients.get(databaseUrl);
  if (existing) return existing;

  const client = build(databaseUrl, true);
  clients.set(databaseUrl, client);
  return client;
}

type PostgresDatabase = ReturnType<typeof drizzlePostgres<typeof schema>>;

export type Database = PostgresDatabase;
