import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createSeededDb, MINT_LEAF, SAMPLE_WALLET, TINY_FOX, UNKNOWN } from "./helpers";

describe("토큰 조회", () => {
  let app: ReturnType<typeof createApp>;
  beforeAll(async () => {
    app = createApp(await createSeededDb());
  });

  const get = async (path: string) => {
    const res = await app.request(path);
    return { status: res.status, body: (await res.json()) as any };
  };
  const names = async (q: string) =>
    (await get(`/api/tokens?q=${encodeURIComponent(q)}`)).body.items.map((i: any) => i.name);

  it("이름순 목록을 준다", async () => {
    const { status, body } = await get("/api/tokens");
    expect(status).toBe(200);
    expect(body.items.map((i: any) => i.name)).toEqual([
      "Blue Marble",
      "Mint Leaf",
      "Night Owl",
      "Paper Boat",
      "Tiny Fox",
      "Wave Point",
    ]);
    expect(body.items[1]).toEqual({
      address: MINT_LEAF,
      name: "Mint Leaf",
      symbol: "MLEAF",
      imageUrl: "/samples/mint-leaf.svg",
      decimals: 18,
      totalSupply: "1000000000000000000000000",
      kind: "pro",
      ownerAddress: SAMPLE_WALLET,
      permissions: {
        mintable: true,
        burnable: true,
        freezable: true,
        blacklistable: true,
        recoverable: true,
        ownerChangeable: true,
      },
    });
  });

  it("이름, 심볼, 주소로 찾는다", async () => {
    expect(await names("fox")).toEqual(["Tiny Fox"]);
    expect(await names("wavep")).toEqual(["Wave Point"]);
    expect(await names(MINT_LEAF.toUpperCase().replace("0X", "0x"))).toEqual(["Mint Leaf"]);
    expect(await names("없는이름")).toEqual([]);
    expect(await names("%")).toEqual([]);
  });

  it("상세는 보유자를 많은 순서로 주고, 비율의 합은 100이다", async () => {
    const { status, body } = await get(`/api/tokens/${MINT_LEAF}`);
    expect(status).toBe(200);
    expect(body.hasLaunchpad).toBe(true);
    expect(body.holders[0]).toEqual({
      address: SAMPLE_WALLET,
      balance: "420000000000000000000000",
      percentage: 42,
    });
    const percentages = body.holders.map((h: any) => h.percentage);
    expect(percentages).toEqual([...percentages].sort((a, b) => b - a));
    expect(percentages.reduce((a: number, b: number) => a + b)).toBe(100);
    expect(body.socialLinks[0]).toEqual({
      type: "website",
      url: "https://example.com/mint-leaf/website",
    });
  });

  it("런치패드와 링크가 없는 토큰도 조회된다", async () => {
    const { body } = await get(`/api/tokens/${TINY_FOX.toUpperCase().replace("0X", "0x")}`);
    expect(body).toMatchObject({ address: TINY_FOX, hasLaunchpad: false, socialLinks: [] });
  });

  it("없는 주소는 404, 잘못된 주소와 긴 검색어는 400", async () => {
    const missing = await get(`/api/tokens/${UNKNOWN}`);
    expect([missing.status, missing.body.error.code]).toEqual([404, "TOKEN_NOT_FOUND"]);
    const invalid = await get("/api/tokens/hello");
    expect([invalid.status, invalid.body.error.code]).toEqual([400, "INVALID_ADDRESS"]);
    const long = await get(`/api/tokens?q=${"a".repeat(101)}`);
    expect([long.status, long.body.error.code]).toEqual([400, "INVALID_QUERY"]);
  });
});
