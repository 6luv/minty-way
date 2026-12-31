import { ContractFactory } from "ethers";
import { beforeAll, describe, expect, it } from "vitest";
import { tokenAbi, toSteps, type Action } from "../../vite/src/chain/actions";
import { socialLinksMessage } from "../../vite/src/chain/social-links";
import { createChainApp, createToken, UNIT, UNKNOWN, type ChainApp } from "./helpers";

const lower = (value: string) => value.toLowerCase();
const HOUR = 3600;

describe("거래 반영", () => {
  let t: ChainApp;
  let token: string;
  beforeAll(async () => {
    t = await createChainApp();
    token = (await t.act(t.seller, createToken("pro"))).deployed;
  });

  const holders = async () =>
    Object.fromEntries(
      (await t.get(`/api/tokens/${token}`)).holders.map((h: any) => [h.address, BigInt(h.balance) / UNIT]),
    );

  it("배포한 토큰을 종류와 권한까지 저장한다", async () => {
    const detail = await t.get(`/api/tokens/${token}`);
    expect(detail).toMatchObject({
      name: "Lemon Tea",
      kind: "pro",
      ownerAddress: lower(t.seller.address),
      totalSupply: (1000n * UNIT).toString(),
      permissions: { mintable: true, freezable: true, recoverable: true, ownerChangeable: true },
      holders: [{ address: lower(t.seller.address), percentage: 100 }],
      hasLaunchpad: false,
    });
  });

  it.each(["meme", "basic"] as const)("%s의 권한은 가진 것만 켜진다", async (kind) => {
    const { deployed } = await t.act(t.seller, createToken(kind));
    const { permissions, kind: saved } = await t.get(`/api/tokens/${deployed}`);
    expect(saved).toBe(kind);
    expect(permissions).toMatchObject({ mintable: kind === "basic", freezable: false, ownerChangeable: kind === "basic" });
  });

  it("소유자를 따로 정하면 만든 뒤 넘긴다", async () => {
    const action = { ...createToken("basic"), ownerAddress: t.other.address } as Action;
    const { deployed } = await t.act(t.seller, action);
    expect((await t.get(`/api/tokens/${deployed}`)).ownerAddress).toBe(lower(t.other.address));
  });

  it("여러 명에게 보내면 모두의 잔액이 바뀐다", async () => {
    await t.act(t.seller, {
      type: "transfer",
      token,
      recipients: [
        { address: t.buyer.address, amount: (30n * UNIT).toString() },
        { address: UNKNOWN, amount: (20n * UNIT).toString() },
      ],
    });
    expect(await holders()).toEqual({
      [lower(t.seller.address)]: 950n,
      [lower(t.buyer.address)]: 30n,
      [UNKNOWN]: 20n,
    });
    const mine = await t.get(`/api/wallets/${t.buyer.address}/tokens`);
    expect(mine.items).toMatchObject([{ address: token, balance: (30n * UNIT).toString() }]);
  });

  it("모두 보내면 보유자에서 빠진다", async () => {
    const recipients = [{ address: UNKNOWN, amount: (30n * UNIT).toString() }];
    await t.act(t.buyer, { type: "transfer", token, recipients });
    expect(await holders()).toEqual({ [lower(t.seller.address)]: 950n, [UNKNOWN]: 50n });
  });

  it("추가 발행, 소각, 복구, 권한 부여, 권한 없애기를 반영한다", async () => {
    const amount = (10n * UNIT).toString();
    await t.act(t.seller, { type: "mint", token, account: UNKNOWN, amount });
    await t.act(t.seller, { type: "burn", token, account: UNKNOWN, amount });
    await t.act(t.seller, { type: "recover", token, from: UNKNOWN, to: t.other.address, amount });
    expect(await holders()).toMatchObject({ [UNKNOWN]: 40n, [lower(t.other.address)]: 10n });

    await t.act(t.seller, { type: "grantPermission", token, permission: "mintable", account: t.other.address });
    await t.act(t.other, { type: "mint", token, account: t.other.address, amount });
    expect((await t.get(`/api/tokens/${token}`)).totalSupply).toBe((1010n * UNIT).toString());

    await t.act(t.seller, { type: "removePermission", token, permission: "burnable" });
    expect((await t.get(`/api/tokens/${token}`)).permissions).toMatchObject({ burnable: false, mintable: true });
  });

  it("같은 거래를 다시 보내도 결과가 같다", async () => {
    const { hash } = await t.act(t.seller, createToken("meme", "Twice"));
    const before = await t.get("/api/tokens?q=Twice");
    expect((await t.post({ hash })).status).toBe(200);
    expect(await t.get("/api/tokens?q=Twice")).toEqual(before);
    expect(before.items).toHaveLength(1);
  });

  it("옛 거래를 나중에 알려도 새 상태를 되돌리지 않는다", async () => {
    const [send] = toSteps(
      { type: "transfer", token, recipients: [{ address: t.buyer.address, amount: "1" }] },
      { from: t.seller.address, contracts: t.contracts },
    );
    const old = await (await t.seller.sendTransaction(send!(""))).wait();
    await t.act(t.seller, { type: "transfer", token, recipients: [{ address: t.buyer.address, amount: "2" }] });
    await t.post({ hash: old!.hash });
    const { holders } = await t.get(`/api/tokens/${token}`);
    expect(holders.find((h: any) => h.address === lower(t.buyer.address)).balance).toBe("3");
  });

  it("아직 없는 거래는 pending, 실패한 거래는 failed이고 저장하지 않는다", async () => {
    const pending = await t.post({ hash: `0x${"12".repeat(32)}` });
    expect(await pending.json()).toEqual({ status: "pending", tokenAddress: null });

    const data = tokenAbi.encodeFunctionData("mint", [UNKNOWN, 1n]);
    // 로컬 체인은 실패한 거래도 블록에 넣고, 오류에 거래 번호를 담는다.
    const error = await t.buyer.sendTransaction({ to: token, data, gasLimit: 200_000n }).catch((e) => e);
    expect(await (await t.post({ hash: error.error.data.txHash })).json()).toEqual({ status: "failed", tokenAddress: null });
  });

  it("이 서비스의 코드가 아닌 컨트랙트는 저장하지 않는다", async () => {
    const fake = await new ContractFactory([], "0x6001600c60003960016000f300", t.seller).deploy();
    await fake.waitForDeployment();
    const count = (await t.get("/api/tokens")).items.length;
    const res = await t.post({ hash: fake.deploymentTransaction()!.hash });
    expect(await res.json()).toEqual({ status: "confirmed", tokenAddress: null });
    expect((await t.get("/api/tokens")).items).toHaveLength(count);
  });

  it.each([{}, { hash: "0x12" }, { hash: `0x${"1".repeat(64)}`, other: 1 }])("잘못된 본문 %j는 400", async (body) => {
    expect((await t.post(body)).status).toBe(400);
  });

  it("요청이 너무 많으면 429", async () => {
    const limited = await createChainApp({ allowWrite: async () => false });
    expect((await limited.post({ hash: `0x${"1".repeat(64)}` })).status).toBe(429);
  });

  describe("런치패드", () => {
    const launchpad = async (over: Partial<Extract<Action, { type: "createLaunchpad" }>> = {}) => {
      const start = await t.now();
      const at = (hours: number) => new Date((start + hours * HOUR) * 1000).toISOString();
      return {
        type: "createLaunchpad" as const,
        token,
        description: "레몬차 이야기",
        tokenPool: (100n * UNIT).toString(),
        targetAmountWei: "2000",
        winningTickets: 2,
        schedule: {
          subscriptionStartAt: at(0),
          subscriptionEndAt: at(1),
          ticketStartAt: at(1),
          ticketEndAt: at(2),
          lotteryStartAt: at(2),
          lotteryEndAt: at(3),
          redemptionAt: at(3),
        },
        ...over,
      };
    };

    it("남의 토큰으로는 런치패드를 등록할 수 없다", async () => {
      const [open] = toSteps(await launchpad(), { from: t.buyer.address, contracts: t.contracts });
      const receipt = await (await t.buyer.sendTransaction(open!(""))).wait();
      const res = await t.post({ hash: receipt!.hash });
      expect(res.status).toBe(403);
      expect((await t.get("/api/launchpads")).items).toHaveLength(0);
    });

    it("만들고, 구독하고, 사고, 추첨하고, 받는다", async () => {
      const { deployed: sale, status } = await t.act(t.seller, await launchpad());
      expect(status).toBe(200);
      const path = `/api/launchpads/${token}`;
      expect(await t.get(path)).toMatchObject({
        launchpadAddress: sale,
        description: "레몬차 이야기",
        ticketPriceWei: "1000",
        targetAmountWei: "2000",
        winningTickets: 2,
        subscriberCount: 0,
      });
      // 맡긴 토큰은 판매 컨트랙트가 가진다.
      expect((await holders())[sale]).toBe(100n);

      await t.act(t.buyer, { type: "subscribe", launchpad: sale });
      expect((await t.get(path)).subscriberCount).toBe(1);
      await t.skip(HOUR);
      await t.act(t.buyer, { type: "buyTickets", launchpad: sale, quantity: 3, ticketPriceWei: "1000" });
      await t.skip(HOUR);
      await t.act(t.seller, { type: "draw", launchpad: sale }, [[t.buyer.address, 2]]);
      await t.skip(HOUR);

      const before = (await holders())[lower(t.buyer.address)] ?? 0n;
      await t.act(t.buyer, { type: "claim", launchpad: sale });
      await t.act(t.buyer, { type: "refund", launchpad: sale });
      await t.act(t.seller, { type: "redeem", launchpad: sale });
      expect((await holders())[lower(t.buyer.address)]).toBe(before + 100n);
      expect((await holders())[sale]).toBeUndefined();
      expect(await t.provider.getBalance(sale)).toBe(0n);
      expect((await t.get(`/api/tokens/${token}`)).hasLaunchpad).toBe(true);
    });

    it("이미 런치패드가 있는 토큰이면 409", async () => {
      expect((await t.act(t.seller, await launchpad())).status).toBe(409);
    });
  });

  describe("소셜 링크", () => {
    const save = async (signer: ChainApp["seller"], links: any[], issuedAt = new Date().toISOString(), signed = links) =>
      t.post(
        { socialLinks: links, issuedAt, signature: await signer.signMessage(socialLinksMessage(token, signed, issuedAt)) },
        `/api/tokens/${token}/social-links`,
        "PUT",
      );
    const links = [{ type: "website", url: "https://example.com/lemon" }];

    it("소유자의 서명이면 전부 바꾼다", async () => {
      expect((await save(t.seller, links)).status).toBe(200);
      expect((await t.get(`/api/tokens/${token}`)).socialLinks).toEqual(links);
      expect((await save(t.seller, [])).status).toBe(200);
      expect((await t.get(`/api/tokens/${token}`)).socialLinks).toEqual([]);
    });

    it("다른 사람, 다른 내용, 오래된 서명은 401", async () => {
      expect((await save(t.buyer, links)).status).toBe(401);
      expect((await save(t.seller, links, undefined, [])).status).toBe(401);
      expect((await save(t.seller, links, new Date(Date.now() - 11 * 60_000).toISOString())).status).toBe(401);
      expect((await t.get(`/api/tokens/${token}`)).socialLinks).toEqual([]);
    });

    it("https가 아닌 주소는 400", async () => {
      expect((await save(t.seller, [{ type: "x", url: "javascript:alert(1)" }])).status).toBe(400);
    });
  });
});
