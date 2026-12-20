/**
 * @file Singleton PostgreSQL client, Drizzle ORM handle, and DB health checks.
 * Usage: Import `getDb()` across server repositories/services and `checkDbHealth()`
 * in `/readyz`; never import in client components or pure planning modules.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import dns from "node:dns/promises";
import net from "node:net";
import postgres from "postgres";
import { getEnv, type Env } from "../env";
import * as schema from "./schema";

let clientInstance: ReturnType<typeof postgres> | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

/**
 * Creates a Postgres socket after explicit A/AAAA resolution.
 * Some Supabase direct database hosts are IPv6-only and Node's default
 * getaddrinfo path can report ENOTFOUND on Windows even when AAAA resolution
 * and IPv6 connectivity are available. We resolve both families explicitly,
 * prefer IPv4 when present, and retain the original hostname for TLS SNI.
 */
async function createResolvedSocket(options: {
  host: string[];
  port: number[];
}) {
  const hostname = options.host[0] ?? "localhost";
  const port = options.port[0] ?? 5432;
  const literalFamily = net.isIP(hostname);
  let address = hostname;
  let family = literalFamily;

  if (!literalFamily) {
    const [ipv4, ipv6] = await Promise.allSettled([
      dns.resolve4(hostname),
      dns.resolve6(hostname),
    ]);
    const ipv4Address = ipv4.status === "fulfilled" ? ipv4.value[0] : undefined;
    const ipv6Address = ipv6.status === "fulfilled" ? ipv6.value[0] : undefined;
    address = ipv4Address ?? ipv6Address ?? hostname;
    family = ipv4Address ? 4 : ipv6Address ? 6 : 0;
  }

  const socket = new net.Socket();
  await new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => {
      socket.removeListener("connect", onConnect);
      reject(error);
    };
    const onConnect = () => {
      socket.removeListener("error", onError);
      resolve();
    };
    socket.once("error", onError);
    socket.once("connect", onConnect);
    socket.connect({ host: address, port, ...(family ? { family } : {}) });
  });
  const postgresSocket = socket as net.Socket & { host: string; port: number };
  postgresSocket.host = hostname;
  postgresSocket.port = port;
  return postgresSocket;
}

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
    socket: createResolvedSocket,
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
