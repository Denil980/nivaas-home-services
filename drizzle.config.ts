import { defineConfig } from "drizzle-kit";

/**
 * Drizzle configuration.
 *
 * The connection string is read from DATABASE_URL so the same config drives
 * local development and production schema pushes. The fallback matches the
 * local development database.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
  },
});
