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
function isNeonUrl(url: string): boolean {
  return /\.neon\.tech|neon\.build/.test(url);
}

/**
 * One client per URL for the lifetime of the isolate. Building a fresh one per
 * request is free on Neon's HTTP driver but opens a new pool every time on a
 * plain connection, which runs the server out of connections under load.
 */
const clients = new Map<string, PostgresDatabase>();

function build(databaseUrl: string): PostgresDatabase {
  if (isNeonUrl(databaseUrl)) {
    return drizzleNeon(neon(databaseUrl), { schema }) as unknown as PostgresDatabase;
  }
  return drizzlePostgres(postgres(databaseUrl, { max: 10 }), { schema });
}

export function createDb(databaseUrl: string): PostgresDatabase {
  const existing = clients.get(databaseUrl);
  if (existing) return existing;

  const client = build(databaseUrl);
  clients.set(databaseUrl, client);
  return client;
}

type PostgresDatabase = ReturnType<typeof drizzlePostgres<typeof schema>>;

export type Database = PostgresDatabase;
