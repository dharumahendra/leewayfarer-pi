import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "./schema";

/** Any Postgres driver, so tests can use an in-memory one. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

let database: Database | undefined;

/** Connects on first use, so the build does not need DATABASE_URL. */
export function getDb(): Database {
  if (database) return database;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");

  const pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 8_000, idleTimeoutMillis: 5_000 });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", (error) => console.error(`Database connection lost: ${error.message}`));
  database = drizzle({ client: pool, schema });
  return database;
}
