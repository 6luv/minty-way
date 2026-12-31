import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { createSeededDb, HOLDER, LEMON, UNKNOWN } from "./helpers";

describe("조회", () => {
  let get: (path: string) => Promise<{ status: number; body: any }>;
  beforeAll(async () => {
    const app = createApp(await createSeededDb());
    get = async (path) => {
      const res = await app.request(path);
      return { status: res.status, body: await res.json() };
    };
  });
  const names = async (path: string) => (await get(path)).body.items.map((item: any) => item.name);

  it("이름순으로 보여주고, 내린 토큰은 뺀다", async () => {
    expect(await names("/api/tokens")).toEqual(["Apple_Pie", "Lemon 100%"]);
    expect((await get(`/api/tokens/${LEMON.replace(/1$/, "3")}`)).status).toBe(404);
  });

  it.each([
    ["lemon", ["Lemon 100%"]],
    ["ltea", ["Lemon 100%"]],
    [LEMON.toUpperCase().slice(2), ["Lemon 100%"]],
    ["%", ["Lemon 100%"]],
    ["_", ["Apple_Pie"]],
    ["없는 이름", []],
  ])("'%s' 검색", async (q, expected) => {
    expect(await names(`/api/tokens?q=${encodeURIComponent(q)}`)).toEqual(expected);
  });

  it("보유량이 0인 주소는 빼고 비율은 둘째 자리까지 버린다", async () => {
    const { body } = await get(`/api/tokens/${LEMON.replace("de", "DE")}`);
    expect(body.holders).toEqual([{ address: HOLDER, balance: "333", percentage: 33.3 }]);
    expect(body.hasLaunchpad).toBe(true);
    expect((await get(`/api/wallets/${UNKNOWN}/tokens`)).body.items).toEqual([]);
  });

  it("런치패드의 가격을 계산한다", async () => {
    expect((await get("/api/launchpads?q=apple")).body.items).toEqual([]);
    const { body } = await get(`/api/launchpads/${LEMON}`);
    expect(body).toMatchObject({ ticketPriceWei: "10", tokenPriceWei: "0", winningTickets: 5 });
    expect(body.schedule.redemptionAt).toBe("2026-01-04T00:00:00.000Z");
  });

  it("형식이 틀리면 400, 없으면 404", async () => {
    expect((await get("/api/tokens/0x1")).body.error.code).toBe("INVALID_ADDRESS");
    expect((await get(`/api/tokens?q=${"a".repeat(101)}`)).body.error.code).toBe("INVALID_QUERY");
    expect((await get(`/api/launchpads/${UNKNOWN}`)).body.error.code).toBe("LAUNCHPAD_NOT_FOUND");
  });
});
