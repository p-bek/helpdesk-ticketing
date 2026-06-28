import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import * as schema from "./schema";

// Single-file SQLite DB in the project root. Reused across hot reloads via a
// global cache so we don't open a new connection on every request in dev.
const DB_PATH = process.env.HELPDESK_DB_PATH ?? path.join(process.cwd(), "helpdesk.db");

const globalForDb = globalThis as unknown as {
  __helpdeskSqlite?: Database.Database;
};

const sqlite =
  globalForDb.__helpdeskSqlite ??
  (() => {
    const conn = new Database(DB_PATH);
    conn.pragma("journal_mode = WAL");
    conn.pragma("foreign_keys = ON");
    return conn;
  })();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__helpdeskSqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });
export { schema };
