import { beforeEach, describe, expect, it } from "vitest";
import { launchpads, socialLinks, tokenHolders, tokens } from "../src/db/schema";
import { createEmptyDb, MINT_LEAF, UNKNOWN } from "./helpers";

type Db = Awaited<ReturnType<typeof createEmptyDb>>;

const token: typeof tokens.$inferInsert = {
  address: MINT_LEAF,
  name: "Test",
  symbol: "TEST",
  totalSupply: 1000n,
  kind: "meme",
  ownerAddress: UNKNOWN,
};
const day = (n: number) => new Date(Date.UTC(2026, 0, n));
const launchpad: typeof launchpads.$inferInsert = {
  tokenAddress: MINT_LEAF,
  description: "설명",
  tokenPool: 100n,
  targetAmountWei: 9n,
  winningTickets: 3,
  subscriptionStartAt: day(1),
  subscriptionEndAt: day(2),
  ticketStartAt: day(2),
  ticketEndAt: day(3),
  lotteryStartAt: day(3),
  lotteryEndAt: day(4),
  redemptionAt: day(4),
};

// Drizzle은 DB 오류를 cause에 담는다. 의도한 제약에서 막혔는지 코드로 확인한다.
const CHECK = "23514";
const UNIQUE = "23505";
const rejectedWith = (code: string) => ({ cause: { code } });

describe("테이블 규칙", () => {
  let db: Db;
  beforeEach(async () => {
    db = await createEmptyDb();
  });

  it("uint256 최댓값을 그대로 저장한다", async () => {
    const max = 2n ** 256n - 1n;
    await db.insert(tokens).values({ ...token, totalSupply: max });
    expect((await db.select().from(tokens))[0]?.totalSupply).toBe(max);
  });

  it.each([
    ["대문자 주소", { address: MINT_LEAF.replace("de", "DE") }],
    ["짧은 소유자 주소", { ownerAddress: "0x123" }],
    ["0인 발행량", { totalSupply: 0n }],
    ["19자리 소수", { decimals: 19 }],
  ])("토큰: %s 거부", async (_, bad) => {
    await expect(db.insert(tokens).values({ ...token, ...bad })).rejects.toMatchObject(
      rejectedWith(CHECK),
    );
  });

  it.each([
    ["나누어떨어지지 않는 목표 금액", { targetAmountWei: 10n }],
    ["음수 판매 수량", { tokenPool: -1n }],
    ["0인 목표 금액", { targetAmountWei: 0n }],
    ["0인 당첨 티켓", { winningTickets: 0 }],
    ["음수 구독자", { subscriberCount: -1 }],
    ["구독 시작과 종료가 같음", { subscriptionEndAt: day(1) }],
    ["티켓이 구독 종료보다 빠름", { ticketStartAt: day(1) }],
    ["분배가 추첨 종료보다 빠름", { redemptionAt: day(3) }],
  ])("런치패드: %s 거부", async (_, bad) => {
    await db.insert(tokens).values(token);
    await expect(
      db.insert(launchpads).values({ ...launchpad, ...bad }),
    ).rejects.toMatchObject(rejectedWith(CHECK));
  });

  it("한 토큰에 런치패드는 하나만 허용한다", async () => {
    await db.insert(tokens).values(token);
    await db.insert(launchpads).values(launchpad);
    await expect(db.insert(launchpads).values(launchpad)).rejects.toMatchObject(
      rejectedWith(UNIQUE),
    );
  });

  it("0인 보유량과 https가 아닌 링크를 거부한다", async () => {
    await db.insert(tokens).values(token);
    await expect(
      db.insert(tokenHolders).values({ tokenAddress: MINT_LEAF, holderAddress: UNKNOWN, balance: 0n }),
    ).rejects.toMatchObject(rejectedWith(CHECK));
    await expect(
      db.insert(socialLinks).values({ tokenAddress: MINT_LEAF, type: "x", url: "http://example.com" }),
    ).rejects.toMatchObject(rejectedWith(CHECK));
  });

  it("토큰을 지우면 연결된 데이터도 지운다", async () => {
    await db.insert(tokens).values(token);
    await db.insert(launchpads).values(launchpad);
    await db.insert(tokenHolders).values({ tokenAddress: MINT_LEAF, holderAddress: UNKNOWN, balance: 1n });
    await db.delete(tokens);
    expect(await db.select().from(launchpads)).toHaveLength(0);
    expect(await db.select().from(tokenHolders)).toHaveLength(0);
  });
});
