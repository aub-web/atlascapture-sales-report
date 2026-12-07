import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations take a session-level advisory lock, which Neon's pooled
    // "-pooler" endpoint does not support (it hangs, then P1002). The app
    // uses the pooled DATABASE_URL at runtime; the CLI needs the direct one.
    // NEON_* are fallbacks for hosts that reserve the plain names; see
    // lib/prisma.ts. Falling back to the pooled URL last keeps `generate`
    // working where only that one is set.
    url:
      process.env["DIRECT_DATABASE_URL"] ??
      process.env["NEON_DIRECT_DATABASE_URL"] ??
      process.env["DATABASE_URL"] ??
      process.env["NEON_DATABASE_URL"],
  },
});
