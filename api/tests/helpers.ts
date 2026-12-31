import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { createApp, type AppOptions } from "../src/app";
import { seed } from "../src/db/seed";

export async function createEmptyDb() {
  const db = drizzle(new PGlite());
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
  return db;
}

export async function createSeededDb() {
  const db = await createEmptyDb();
  await seed(db);
  return db;
}

export const MINT_LEAF = "0xde30000000000000000000000000000000000001";
export const PAPER_BOAT = "0xde30000000000000000000000000000000000002";
export const TINY_FOX = "0xde30000000000000000000000000000000000005";
export const UNKNOWN = "0x1111111111111111111111111111111111111111";
export const SAMPLE_WALLET = "0xde300000000000000000000000000000000000ff";

/** 시각을 바꿔가며 체험 공간을 시험하는 앱 */
export async function createWorkspaceApp(options: Omit<AppOptions, "now"> = {}) {
  const db = await createSeededDb();
  const start = new Date("2026-12-31T05:00:00.000Z").getTime();
  let time = start;
  const clock = {
    now: () => new Date(time),
    advance: (ms: number) => void (time += ms),
    reset: () => void (time = start),
  };
  return { db, clock, app: createApp(db, { ...options, now: clock.now }) };
}

/** 체험 공간을 하나 만들고, 그 쿠키로 요청하는 방문자 */
export async function createVisitor(app: ReturnType<typeof createApp>) {
  const res = await app.request("/api/workspace", { method: "POST" });
  if (res.status !== 201) throw new Error(`체험 공간을 만들지 못했습니다: ${res.status}`);
  const cookie = res.headers.get("Set-Cookie")!.split(";")[0]!;
  const request = async (path: string, init: { method?: string; body?: unknown } = {}) =>
    app.request(path, {
      method: init.method,
      headers: { Cookie: cookie, ...(init.body !== undefined && { "Content-Type": "application/json" }) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  return { cookie, request };
}
export type Visitor = Awaited<ReturnType<typeof createVisitor>>;
