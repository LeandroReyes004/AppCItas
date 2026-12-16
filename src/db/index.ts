import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

const DEFAULT_DB_URL = "file:./data/booking.db";

function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL ?? DEFAULT_DB_URL;

  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length);
    const absolutePath = path.isAbsolute(filePath)
      ? filePath
      : path.resolve(process.cwd(), filePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    return `file:${absolutePath}`;
  }

  return url;
}

const globalForDb = globalThis as unknown as {
  __bookingDbClient?: Client;
  __bookingDb?: LibSQLDatabase<typeof schema>;
};

export const sqliteClient =
  globalForDb.__bookingDbClient ??
  createClient({
    url: resolveDatabaseUrl(),
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });

export const db =
  globalForDb.__bookingDb ?? drizzle(sqliteClient, { schema });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__bookingDbClient = sqliteClient;
  globalForDb.__bookingDb = db;
}
