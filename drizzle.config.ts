import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL ?? "file:./data/booking.db";
const authToken = process.env.DATABASE_AUTH_TOKEN;

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: authToken ? "turso" : "sqlite",
  dbCredentials: authToken ? { url, authToken } : { url },
});
