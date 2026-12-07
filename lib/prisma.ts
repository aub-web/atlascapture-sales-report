import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

// Neon's pooled "-pooler" endpoint at runtime: serverless invocations are
// short-lived, so pooling avoids exhausting connections. Migrations use the
// direct endpoint instead — see prisma.config.ts.
function makeClient() {
  // NEON_DATABASE_URL is a fallback because some hosts reserve the name
  // DATABASE_URL for a database of their own and will not let you set it:
  // Netlify's database extension is one. Either name works; DATABASE_URL
  // wins when both are present.
  const connectionString = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL;
  // Without this the pg driver quietly falls back to localhost:5432 and the
  // failure surfaces as a bare ECONNREFUSED inside a prerender, which says
  // nothing about the cause. The build prerenders pages that read from
  // Postgres, so this is needed at build time as well as at runtime.
  if (!connectionString) {
    throw new Error(
      "No database URL. Set DATABASE_URL, or NEON_DATABASE_URL if the host reserves that name. " +
        "It is needed when the site is built as well as when it runs, " +
        "because the build prerenders pages that read from the database. " +
        "On Netlify: Site configuration -> Environment variables, with the Builds scope ticked.",
    );
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof makeClient>;
};

export const prisma = globalForPrisma.prisma ?? makeClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
