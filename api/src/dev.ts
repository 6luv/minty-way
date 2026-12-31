import { serve } from "@hono/node-server";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { createApp } from "./app";
import { createRpc, SEPOLIA_RPC } from "./chain/rpc";

// 계정이나 설치 없이 실행하도록 메모리에 PostgreSQL을 띄운다. 처음에는 비어 있다.
const db = drizzle(new PGlite());
await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });

const rpc = createRpc(process.env.SEPOLIA_RPC_URL ?? SEPOLIA_RPC);
serve({ fetch: createApp(db, { rpc }).fetch, port: 8787, hostname: "localhost" }, ({ port }) => {
  console.log(`API: http://localhost:${port}/api/tokens`);
});
