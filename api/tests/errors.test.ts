import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { tokens } from "../src/db/schema";
import { createSeededDb } from "./helpers";

describe("공통 오류", () => {
  let db: Awaited<ReturnType<typeof createSeededDb>>;
  beforeAll(async () => {
    db = await createSeededDb();
  });

  it("없는 경로는 404", async () => {
    const res = await createApp(db).request("/api/nothing");
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "NOT_FOUND" } });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])("%s 요청은 405이고 데이터는 그대로다", async (method) => {
    const res = await createApp(db).request("/api/tokens", { method });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET, HEAD");
    expect(await res.json()).toMatchObject({ error: { code: "METHOD_NOT_ALLOWED" } });
    expect(await db.select().from(tokens)).toHaveLength(6);
  });
});
