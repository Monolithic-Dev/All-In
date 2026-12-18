import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv, type Env } from "../env";
import * as schema from "./schema";

let clientInstance: ReturnType<typeof postgres> | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

/** Builds bounded PostgreSQL pool and session timeout options per environment. */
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

/** Returns the singleton PostgreSQL client configured with bounded pool and timeouts. */
export function getDbClient() {
  if (!clientInstance) {
    const env = getEnv();
    clientInstance = postgres(env.DATABASE_URL, getDbClientOptions(env));
  }
  return clientInstance;
}

export function getDb() {
  if (!dbInstance) {
    dbInstance = drizzle(getDbClient(), { schema });
  }
  return dbInstance;
}

export async function checkDbHealth(): Promise<boolean> {
  try {
    const client = getDbClient();
    await client`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

export async function closeDb(): Promise<void> {
  if (clientInstance) {
    await clientInstance.end();
    clientInstance = null;
    dbInstance = null;
  }
}
