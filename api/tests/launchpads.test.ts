import { beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { createEmptyDb, createSeededDb, MINT_LEAF, TINY_FOX, UNKNOWN } from "./helpers";

const now = () => new Date("2027-06-15T12:00:00Z");

describe("런치패드 조회", () => {
  let app: ReturnType<typeof createApp>;
  beforeAll(async () => {
    app = createApp(await createSeededDb(), { now });
  });

  const get = async (path: string) => {
    const res = await app.request(path);
    return { status: res.status, headers: res.headers, body: (await res.json()) as any };
  };
  const names = async (q: string) =>
    (await get(`/api/launchpads?q=${encodeURIComponent(q)}`)).body.items.map((i: any) => i.name);

  it("이름순 목록과 오늘 기준 일정을 준다", async () => {
    const { status, headers, body } = await get("/api/launchpads");
    expect(status).toBe(200);
    expect(headers.get("cache-control")).toBe("public, max-age=60");
    expect(body.items.map((i: any) => i.name)).toEqual([
      "Blue Marble",
      "Mint Leaf",
      "Night Owl",
      "Paper Boat",
    ]);
    expect(body.items[1]).toEqual({
      tokenAddress: MINT_LEAF,
      name: "Mint Leaf",
      symbol: "MLEAF",
      imageUrl: "/samples/mint-leaf.svg",
      schedule: {
        subscriptionStartAt: "2027-06-14T03:00:00.000Z",
        subscriptionEndAt: "2027-06-18T03:00:00.000Z",
        ticketStartAt: "2027-06-19T03:00:00.000Z",
        ticketEndAt: "2027-06-23T03:00:00.000Z",
        lotteryStartAt: "2027-06-24T03:00:00.000Z",
        lotteryEndAt: "2027-06-24T04:00:00.000Z",
        redemptionAt: "2027-06-25T03:00:00.000Z",
      },
    });
  });

  it("이름과 심볼 일부로 찾고, 대소문자와 앞뒤 공백은 무시한다", async () => {
    expect(await names("mint")).toEqual(["Mint Leaf"]);
    expect(await names("  NOWL ")).toEqual(["Night Owl"]);
  });

  it.each(["없는이름", "%", "_", "\\", MINT_LEAF])("%s 검색은 빈 목록이다", async (q) => {
    expect(await names(q)).toEqual([]);
  });

  it("빈 검색어는 전체 목록이다", async () => {
    expect(await names("")).toHaveLength(4);
  });

  it("100자까지 허용하고 넘으면 400", async () => {
    expect((await get(`/api/launchpads?q=${"a".repeat(100)}`)).status).toBe(200);
    const { status, body } = await get(`/api/launchpads?q=${"a".repeat(101)}`);
    expect(status).toBe(400);
    expect(body.error.code).toBe("INVALID_QUERY");
  });

  it("상세는 가격을 계산해 문자열로 준다", async () => {
    const { status, body } = await get(`/api/launchpads/${MINT_LEAF}`);
    expect(status).toBe(200);
    expect(body).toMatchObject({
      name: "Mint Leaf",
      ownerAddress: "0xde300000000000000000000000000000000000ff",
      decimals: 18,
      totalSupply: "1000000000000000000000000",
      tokenPool: "100000000000000000000000",
      targetAmountWei: "10000000000000000000",
      winningTickets: 100,
      ticketPriceWei: "100000000000000000",
      tokenPriceWei: "100000000000000",
      subscriberCount: 128,
    });
    expect(body.socialLinks.map((l: any) => l.type)).toEqual(["website", "whitepaper", "github", "x"]);
    expect(body).not.toHaveProperty("demoPhase");
  });

  it("주소의 대소문자를 구분하지 않는다", async () => {
    const { status, body } = await get(`/api/launchpads/${MINT_LEAF.replace("de", "DE")}`);
    expect(status).toBe(200);
    expect(body.tokenAddress).toBe(MINT_LEAF);
  });

  it.each([UNKNOWN, TINY_FOX])("런치패드가 없는 주소 %s는 404", async (address) => {
    const { status, body } = await get(`/api/launchpads/${address}`);
    expect(status).toBe(404);
    expect(body.error.code).toBe("LAUNCHPAD_NOT_FOUND");
  });

  it("잘못된 주소는 400", async () => {
    const { status, body } = await get("/api/launchpads/0x123");
    expect(status).toBe(400);
    expect(body.error.code).toBe("INVALID_ADDRESS");
  });

  it("DB 오류는 원인을 숨긴 500", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = await createEmptyDb();
    await broken.$client.close();
    const res = await createApp(broken).request("/api/launchpads");
    const body = await res.text();
    expect(res.status).toBe(500);
    expect(JSON.parse(body)).toEqual({
      error: { code: "INTERNAL_ERROR", message: "잠시 후 다시 시도해 주세요." },
    });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
