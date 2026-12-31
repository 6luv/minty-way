import { beforeAll, describe, expect, it } from "vitest";
import { launchpads, socialLinks, tokenHolders, tokens } from "../src/db/schema";
import { seed } from "../src/db/seed";
import { createSeededDb, SAMPLE_WALLET } from "./helpers";

describe("샘플 데이터", () => {
  let db: Awaited<ReturnType<typeof createSeededDb>>;
  beforeAll(async () => {
    db = await createSeededDb();
  });

  it("여러 번 실행해도 결과가 같다", async () => {
    await seed(db);
    expect(await db.select().from(tokens)).toHaveLength(6);
    expect(await db.select().from(launchpads)).toHaveLength(4);
  });

  it("보유량 합은 발행량과 같고, 판매 수량은 발행량을 넘지 않는다", async () => {
    const holders = await db.select().from(tokenHolders);
    const pads = await db.select().from(launchpads);
    for (const token of await db.select().from(tokens)) {
      const sum = holders
        .filter((h) => h.tokenAddress === token.address)
        .reduce((total, h) => total + h.balance, 0n);
      expect(sum, token.name).toBe(token.totalSupply);
      const pad = pads.find((p) => p.tokenAddress === token.address);
      if (pad) expect(pad.tokenPool <= token.totalSupply, token.name).toBe(true);
    }
  });

  it("세 단계의 런치패드가 모두 있고, 구독과 티켓 단계는 2일 이상이다", async () => {
    const pads = await db.select().from(launchpads);
    expect(new Set(pads.map((p) => p.demoPhase))).toEqual(new Set(["subscription", "ticket", "ended"]));
    const twoDays = 2 * 86_400_000;
    for (const p of pads) {
      expect(+p.subscriptionEndAt - +p.subscriptionStartAt).toBeGreaterThanOrEqual(twoDays);
      expect(+p.ticketEndAt - +p.ticketStartAt).toBeGreaterThanOrEqual(twoDays);
    }
  });

  it("샘플 지갑의 소유와 보유 토큰이 설계와 같다", async () => {
    const all = await db.select().from(tokens);
    const nameOf = new Map(all.map((t) => [t.address, t.name]));
    const owned = all.filter((t) => t.ownerAddress === SAMPLE_WALLET).map((t) => t.name);
    const held = (await db.select().from(tokenHolders))
      .filter((h) => h.holderAddress === SAMPLE_WALLET)
      .map((h) => nameOf.get(h.tokenAddress));
    expect(owned.sort()).toEqual(["Mint Leaf", "Night Owl", "Tiny Fox"]);
    expect(held.sort()).toEqual(["Mint Leaf", "Night Owl", "Paper Boat", "Tiny Fox"]);
  });

  it("링크가 있는 토큰과 없는 토큰이 모두 있다", async () => {
    const linked = new Set((await db.select().from(socialLinks)).map((l) => l.tokenAddress));
    expect(linked.size).toBeGreaterThan(0);
    expect(linked.size).toBeLessThan(6);
  });
});
