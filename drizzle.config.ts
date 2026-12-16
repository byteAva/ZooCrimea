/**
 * HANDOFF: drizzle-kit читает DATABASE_URL из .env через dotenv.
 * Раньше использовался JSON с жёстко вшитым URL — это ломало локальный запуск.
 */
import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const databaseUrl =
  process.env.DATABASE_URL ||
  "postgres://postgres:postgres@127.0.0.1:5432/app_db";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: databaseUrl },
  strict: true,
  verbose: true,
});
