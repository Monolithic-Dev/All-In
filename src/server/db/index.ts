/**
 * @file Singleton PostgreSQL client, Drizzle ORM handle, and DB health checks.
 * Usage: Import `getDb()` across server repositories/services and `checkDbHealth()`
 * in `/readyz`; never import in client components or pure planning modules.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv, type Env } from "../env";
import * as schema from "./schema";

let clientInstance: ReturnType<typeof postgres> | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

/**
 * Builds bounded PostgreSQL connection pool and session timeout options.
 * Caps connections at 5 in development/test (10 in production) and enforces
 * 2s lock_timeout and 5s statement_timeout to fail fast on lock contention.
 */
export function getDbClientOptions(env: Env) {
  return {
    max: env.NODE_ENV === "production" ? 10 : 5,
    idle_timeout: 20,
    connect_timeout: 10,
    connection: {
      lock_timeout: 2000,
      statement_timeout: 5000,
    },
  } as const;
}

/**
 * Returns the lazy singleton postgres-js client configured with getDbClientOptions.
 * Reuses one bounded connection pool per server process so concurrent route
 * handlers do not exhaust PostgreSQL connection limits.
 */
export function getDbClient() {
  if (!clientInstance) {
    const env = getEnv();
    clientInstance = postgres(env.DATABASE_URL, getDbClientOptions(env));
  }
  return clientInstance;
}

/**
 * Returns the Drizzle ORM instance bound to the shared schema and singleton client.
 * Provides typed queries and transaction handles across server services while
 * preserving the bounded pool and session timeouts.
 */
export function getDb() {
  if (!dbInstance) {
    dbInstance = drizzle(getDbClient(), { schema });
  }
  return dbInstance;
}

/**
 * Verifies PostgreSQL reachability for the /readyz readiness endpoint.
 * Runs a lightweight SELECT 1 query and returns false cleanly on error
 * so readiness callers never expose database connection details.
 */
export async function checkDbHealth(): Promise<boolean> {
  try {
    const client = getDbClient();
    await client`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

/**
 * Gracefully closes the active PostgreSQL connection pool and resets singletons.
 * Used during clean shutdown and at the end of integration test suites so
 * open sockets do not keep the Node/Vitest process alive.
 */
export async function closeDb(): Promise<void> {
  if (clientInstance) {
    await clientInstance.end();
    clientInstance = null;
    dbInstance = null;
  }
}
