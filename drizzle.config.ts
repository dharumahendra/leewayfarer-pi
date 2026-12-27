import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// A DATABASE_URL that is already set wins over the file.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
