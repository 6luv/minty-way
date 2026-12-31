import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createSeededDb, SAMPLE_WALLET, UNKNOWN } from "./helpers";

describe("지갑의 보유 토큰 조회", () => {
  let app: ReturnType<typeof createApp>;
  beforeAll(async () => {
    app = createApp(await createSeededDb());
  });

  it("샘플 지갑의 토큰 4개와 수량을 준다", async () => {
    const res = await app.request(`/api/wallets/${SAMPLE_WALLET}/tokens`);
    const body = (await res.json()) as any;
    expect(res.status).toBe(200);
    expect(body.items.map((i: any) => [i.name, i.balance])).toEqual([
      ["Mint Leaf", "420000000000000000000000"],
      ["Night Owl", "150000000000000000000000"],
      ["Paper Boat", "250000000000000000000000"],
      ["Tiny Fox", "7000000000000000000000000"],
    ]);
  });

  it("보유한 토큰이 없으면 빈 목록이다", async () => {
    const res = await app.request(`/api/wallets/${UNKNOWN}/tokens`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ items: [] });
  });

  it("잘못된 주소는 400", async () => {
    const res = await app.request("/api/wallets/0x1/tokens");
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code: "INVALID_ADDRESS" } });
  });

  it("화면에 적힌 샘플 지갑 주소가 샘플 데이터와 같다", async () => {
    const source = await readFile(new URL("../../vite/src/lib/wallet.ts", import.meta.url), "utf8");
    expect(source).toContain(`"${SAMPLE_WALLET}"`);
  });
});
