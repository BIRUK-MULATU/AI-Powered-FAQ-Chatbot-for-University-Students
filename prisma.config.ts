import "dotenv/config";

import { defineConfig } from "prisma/config";

export default defineConfig({
  // Required by `migrations.initShadowDb` below.
  experimental: { externalTables: true },
  schema: "prisma/schema.prisma",
  migrations: {
    seed: "tsx prisma/seed.ts",
    // Prisma's shadow database (used to diff migrations during `migrate dev`)
    // starts empty, so the `vector` type from pgvector isn't available there
    // unless we enable it ourselves before replaying migration history.
    initShadowDb: "CREATE EXTENSION IF NOT EXISTS vector;",
  },
  datasource: {
    // Migrate needs a direct (non-pooled) connection; the app's runtime
    // PrismaClient uses the @prisma/adapter-neon driver adapter instead,
    // see src/lib/database/client.ts. Read directly from process.env (rather
    // than the config helper's `env()`) so commands that don't need a live
    // connection, like `prisma generate`, still work before a database is
    // provisioned.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
