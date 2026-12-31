import { serve } from "@hono/node-server";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { createApp } from "./app";
import { seed } from "./db/seed";

// 계정이나 설치 없이 실행하도록 메모리에 PostgreSQL을 띄우고 샘플을 넣는다.
const db = drizzle(new PGlite());
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
await seed(db);

serve({ fetch: createApp(db).fetch, port: 8787, hostname: "localhost" }, ({ port }) => {
  console.log(`API: http://localhost:${port}/api/tokens`);
});
