import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { WebSocketPostgresClient } from "@/db/ws-postgres";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

/**
 * Database transport selection.
 *
 * A `postgres://` URL uses a standard TCP pool. A `wss://` URL means the
 * database is only reachable through the WebSocket bridge, so the
 * PostgreSQL wire protocol is spoken over a WebSocket instead. Both paths use
 * the identical schema, queries and Drizzle API.
 */
const usesWebSocket = databaseUrl.startsWith("wss://");

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: usesWebSocket ? undefined : databaseUrl,
    max: process.env.NODE_ENV === "production" ? 2 : 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 25_000,
    keepAlive: true,
  });

if (!usesWebSocket && !globalForDb.__arenaNextJsPostgresqlPool) {
  pool.on("error", (err) => {
    console.error("Postgres pool idle client error:", err.message);
  });
}

if (process.env.NODE_ENV !== "production" && !usesWebSocket) {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

/**
 * Builds the Drizzle instance for the active transport.
 *
 * The WebSocket transport implements the small subset of the `pg` client
 * surface that Drizzle relies on: query execution with parameter binding,
 * row arrays and field metadata.
 */
function createDatabase() {
  if (!usesWebSocket) {
    return drizzle(pool);
  }

  const parsed = new URL(databaseUrl as string);
  const client = new WebSocketPostgresClient(parsed.toString(), {
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
    applicationName: "nivaas",
  });

  return drizzle(client as never);
}

export const db = createDatabase();

export { usesWebSocket };
