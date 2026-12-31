import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openApiDocument } from "../src/app";
import { TokenDetail } from "../src/schemas";
import {
  createVisitor,
  createWorkspaceApp,
  MINT_LEAF,
  PAPER_BOAT,
  SAMPLE_WALLET,
  TINY_FOX,
  UNKNOWN,
  type Visitor,
} from "./helpers";

const UNIT = 10n ** 18n;
const units = (n: number) => (BigInt(n) * UNIT).toString();
const wallet = (n: number) => `0x${n.toString(16).padStart(40, "0")}`;
const A = wallet(0xa1);
const B = wallet(0xb2);
const MAX = "9".repeat(78);
const DEFAULT_MESSAGE = "입력한 내용을 확인해 주세요.";
const LINK_MESSAGE = "링크는 https://로 시작하는 300자 이하의 주소여야 합니다.";
const LEMON = { kind: "pro", name: "Lemon Tea", symbol: "LTEA", totalSupply: units(100) };

let setup: Awaited<ReturnType<typeof createWorkspaceApp>>;
let visitor: Visitor;
let publicBefore: unknown;

const publicData = async () =>
  (
    await setup.db.execute(sql`SELECT
      (SELECT json_agg(t ORDER BY t.address) FROM public.tokens t) AS tokens,
      (SELECT json_agg(h ORDER BY h.token_address, h.holder_address) FROM public.token_holders h) AS holders,
      (SELECT json_agg(l ORDER BY l.token_address, l.type) FROM public.social_links l) AS links,
      (SELECT json_agg(p ORDER BY p.token_address) FROM public.launchpads p) AS launchpads`)
  ).rows;

beforeAll(async () => {
  setup = await createWorkspaceApp();
  publicBefore = await publicData();
});
beforeEach(async () => {
  setup.clock.reset();
  visitor = await createVisitor(setup.app);
});
afterAll(async () => {
  expect(await publicData()).toEqual(publicBefore);
});

const post = (path: string, body: unknown) =>
  visitor.request(`/api/workspace${path}`, { method: "POST", body });
const put = (path: string, body: unknown) =>
  visitor.request(`/api/workspace${path}`, { method: "PUT", body });
const remove = (path: string) => visitor.request(`/api/workspace${path}`, { method: "DELETE" });
const get = async (path: string, by = visitor) =>
  (await by.request(`/api/workspace${path}`)).json() as Promise<any>;
const usage = async () => {
  const { actions, createdTokens, recipients } = (await get("")).usage;
  return [actions.used, createdTokens.used, recipients.used];
};
/** 마지막에 만든 체험 공간의 사용량을 바꾼다. */
const setUsage = (column: "action_count" | "token_count" | "recipient_count", value: number) =>
  setup.db.execute(sql`UPDATE demo.workspaces SET ${sql.identifier(column)} = ${value}
    WHERE id = (SELECT max(id) FROM demo.workspaces)`);

async function createToken(body: object = {}) {
  const res = await post("/tokens", { ...LEMON, ...body });
  expect(res.status).toBe(201);
  return (await res.json()) as any;
}

async function expectError(res: Response, status: number, code: string, message?: string) {
  const { error } = (await res.json()) as any;
  expect({ status: res.status, code: error.code }).toEqual({ status, code });
  if (message) expect(error.message).toBe(message);
}

const snapshot = async () => ({
  workspace: await get(""),
  tokens: await get("/tokens"),
  wallet: await get("/wallet-tokens"),
  mint: await get(`/tokens/${MINT_LEAF}`),
  boat: await get(`/tokens/${PAPER_BOAT}`),
});
/** 거절된 요청은 아무것도 바꾸지 않고 횟수에도 넣지 않는다. */
async function expectRejected(send: () => Promise<Response>, status: number, code: string, message?: string) {
  const before = await snapshot();
  await expectError(await send(), status, code, message);
  expect(await snapshot()).toEqual(before);
}

/** 본문을 JSON으로 바꾸지 않고 그대로 보낸다. */
const sendRaw = async (method: string, path: string, body?: string, contentType?: string) =>
  setup.app.request(`/api/workspace${path}`, {
    method,
    headers: { Cookie: visitor.cookie, ...(contentType && { "Content-Type": contentType }) },
    body,
  });

describe.each([
  ["토큰 만들기", "POST", "/tokens", LEMON],
  ["전송", "POST", `/tokens/${MINT_LEAF}/transfers`, { recipients: [{ address: A, amount: "1" }] }],
  ["소셜 링크", "PUT", `/tokens/${MINT_LEAF}/social-links`, { socialLinks: [] }],
])("본문 형식: %s", (_, method, path, valid) => {
  const text = JSON.stringify(valid);
  it.each<[string, string?, string?]>([
    ["본문 없음"],
    ["JSON이라고 했지만 빈 본문", "", "application/json"],
    ["깨진 JSON", text.slice(0, -1), "application/json"],
    ["다른 형식", text, "text/plain"],
    ["폼 형식", text, "application/x-www-form-urlencoded"],
    ["객체가 아님", "[]", "application/json"],
    ["정하지 않은 필드", JSON.stringify({ ...valid, workspaceId: 1 }), "application/json"],
  ])("%s은 INVALID_BODY다", async (_name, body, contentType) => {
    await expectRejected(() => sendRaw(method, path, body, contentType), 400, "INVALID_BODY", DEFAULT_MESSAGE);
  });

  it("charset이 붙은 JSON은 받는다", async () => {
    const res = await sendRaw(method, path, text, "application/json; charset=utf-8");
    expect(res.ok).toBe(true);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });
});

describe("토큰 만들기", () => {
  it("발행량 전부가 샘플 지갑에 들어오고 상세, 보유 토큰, 검색에 나온다", async () => {
    const token = await createToken();
    expect(token).toEqual({
      address: expect.stringMatching(/^0x[0-9a-f]{40}$/),
      ...LEMON,
      imageUrl: null,
      decimals: 18,
      ownerAddress: SAMPLE_WALLET,
      permissions: {
        mintable: true, burnable: true, freezable: true,
        blacklistable: true, recoverable: true, ownerChangeable: true,
      },
      holders: [{ address: SAMPLE_WALLET, balance: units(100), percentage: 100 }],
      socialLinks: [],
      hasLaunchpad: false,
    });
    expect(TokenDetail.strict().safeParse(token).error).toBeUndefined();
    expect(await get(`/tokens/${token.address}`)).toEqual(token);
    expect((await get("/tokens?q=lemon")).items).toHaveLength(1);
    expect((await get("/wallet-tokens")).items).toContainEqual(
      expect.objectContaining({ address: token.address, balance: units(100) }),
    );
    expect(await usage()).toEqual([1, 1, 0]);
  });

  it.each([
    ["meme", []],
    ["basic", ["mintable", "burnable", "ownerChangeable"]],
    ["pro", ["mintable", "burnable", "freezable", "blacklistable", "recoverable", "ownerChangeable"]],
  ])("%s의 권한은 종류로 정한다", async (kind, expected) => {
    const { address, permissions } = await createToken({ kind });
    expect(Object.keys(permissions).filter((key) => permissions[key])).toEqual(expected);
    expect((await get(`/tokens/${address}`)).permissions).toEqual(permissions);
  });

  it("다른 소유자를 정해도 발행량은 샘플 지갑이 갖고, 관리는 할 수 없다", async () => {
    const token = await createToken({ kind: "basic", ownerAddress: "0x" + "AB".repeat(20) });
    expect(token.ownerAddress).toBe("0x" + "ab".repeat(20));
    expect(token.holders[0].address).toBe(SAMPLE_WALLET);
    await expectError(await remove(`/tokens/${token.address}/permissions/mintable`), 403, "NOT_TOKEN_OWNER");
  });

  it("meme은 샘플 지갑만 소유자로 받는다", async () => {
    await createToken({ kind: "meme", ownerAddress: SAMPLE_WALLET.toUpperCase().replace("0X", "0x") });
    await expectRejected(
      () => post("/tokens", { ...LEMON, kind: "meme", ownerAddress: A }), 400, "INVALID_BODY", DEFAULT_MESSAGE,
    );
  });

  it("HTML과 SQL도 글자로 저장하고 앞뒤 공백은 지운다", async () => {
    const name = `<img src=x onerror="alert(1)">'; DROP TABLE demo.tokens; --`;
    const token = await createToken({ name: `  ${name}\n`, symbol: " <b> " });
    expect(await get(`/tokens/${token.address}`)).toMatchObject({ name, symbol: "<b>" });
  });

  it("길이와 발행량의 최대값을 받는다", async () => {
    const name = "🍋".repeat(100);
    const token = await createToken({ name: ` ${name} `, symbol: "가".repeat(20), totalSupply: MAX });
    expect(await get(`/tokens/${token.address}`)).toMatchObject({ name, totalSupply: MAX });
  });

  it.each<[string, object]>([
    ["모르는 종류", { kind: "nft" }],
    ["빈 이름", { name: "   " }],
    ["긴 이름", { name: "a".repeat(101) }],
    ["널 문자 이름", { name: "a\u0000b" }],
    ["짝이 없는 서로게이트", { name: "a\ud800" }],
    ["숫자 이름", { name: 1 }],
    ["빈 심볼", { symbol: "" }],
    ["긴 심볼", { symbol: "a".repeat(21) }],
    ["널 문자 심볼", { symbol: "\u0000" }],
    ["발행량 0", { totalSupply: "0" }],
    ["음수 발행량", { totalSupply: "-1" }],
    ["소수 발행량", { totalSupply: "1.5" }],
    ["숫자 발행량", { totalSupply: 100 }],
    ["79자리 발행량", { totalSupply: "1" + "0".repeat(78) }],
    ["잘못된 소유자", { ownerAddress: "0x1" }],
    ["이미지", { imageUrl: "https://example.com/a.png" }],
  ])("%s은 INVALID_BODY다", async (_, change) => {
    await expectRejected(() => post("/tokens", { ...LEMON, ...change }), 400, "INVALID_BODY", DEFAULT_MESSAGE);
  });

  it("5개까지 만들 수 있다", async () => {
    for (let i = 0; i < 5; i++) await createToken();
    await expectRejected(() => post("/tokens", LEMON), 429, "ACTION_LIMIT", "토큰은 5개까지 만들 수 있습니다.");
  });

  it("200번째 실행은 되고 그 뒤는 거절한다. 실행 횟수를 토큰 수보다 먼저 알린다", async () => {
    await setUsage("action_count", 199);
    await createToken();
    await setUsage("token_count", 5);
    await expectRejected(
      () => post("/tokens", LEMON), 429, "ACTION_LIMIT", "체험 공간의 실행 한도를 모두 사용했습니다.",
    );
  });
});

describe("전송", () => {
  const transfer = (address: string, ...rows: [string, string][]) =>
    post(`/tokens/${address}/transfers`, {
      recipients: rows.map(([to, amount]) => ({ address: to, amount })),
    });
  const holders = async (address: string) =>
    Object.fromEntries((await get(`/tokens/${address}`)).holders.map((h: any) => [h.address, h.balance]));

  it("두 주소로 30개씩 보내면 40개가 남는다", async () => {
    const { address } = await createToken();
    const res = await transfer(address, [A, units(30)], [B, units(30)]);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ balance: units(40), recipientCount: 2 });
    expect(await holders(address)).toEqual({ [SAMPLE_WALLET]: units(40), [A]: units(30), [B]: units(30) });
    expect(await usage()).toEqual([2, 1, 2]);
  });

  it("이미 가진 주소에는 더한다", async () => {
    const { address } = await createToken();
    await transfer(address, [A, units(10)]);
    await transfer(address, [A, units(5)]);
    expect((await holders(address))[A]).toBe(units(15));
  });

  it("합이 잔액보다 크면 한 명에게도 보내지 않는다", async () => {
    const { address } = await createToken();
    await expectRejected(() => transfer(address, [A, units(50)], [B, units(51)]), 409, "INSUFFICIENT_BALANCE");
    expect(await holders(address)).toEqual({ [SAMPLE_WALLET]: units(100) });
  });

  it("80개 보내기를 동시에 두 번 실행하면 하나만 성공한다", async () => {
    const { address } = await createToken();
    const results = await Promise.all([1, 2].map(() => transfer(address, [A, units(80)])));
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await holders(address)).toEqual({ [SAMPLE_WALLET]: units(20), [A]: units(80) });
  });

  it("같은 주소는 대소문자가 달라도 합쳐서 한 명으로 센다", async () => {
    const { address } = await createToken();
    const upper = A.toUpperCase().replace("0X", "0x");
    const res = await transfer(address, [A, units(10)], [B, units(1)], [upper, units(20)]);
    expect(await res.json()).toEqual({ balance: units(69), recipientCount: 2 });
    expect(await holders(address)).toMatchObject({ [A]: units(30), [B]: units(1) });
    expect((await usage())[2]).toBe(2);
  });

  it("전부 보내면 보유 토큰과 보유자에서 사라지고, 다시 보낼 수 없다", async () => {
    const { address } = await createToken();
    expect(await (await transfer(address, [A, units(100)])).json()).toEqual({ balance: "0", recipientCount: 1 });
    expect((await get("/wallet-tokens")).items.map((t: any) => t.address)).not.toContain(address);
    expect(await holders(address)).toEqual({ [A]: units(100) });
    await expectError(await transfer(address, [A, "1"]), 409, "INSUFFICIENT_BALANCE");
  });

  it("소유자가 아니어도 잔액이 있으면 보내고, 가진 적이 없으면 거절한다", async () => {
    expect((await transfer(PAPER_BOAT.replace("de", "DE"), [A, "1"])).status).toBe(200);
    const blueMarble = "0xde30000000000000000000000000000000000004";
    await expectRejected(() => transfer(blueMarble, [A, "1"]), 409, "INSUFFICIENT_BALANCE");
  });

  it("합이 78자리를 넘어도 잔액 부족으로 알린다", async () => {
    const { address } = await createToken({ totalSupply: MAX });
    await expectRejected(() => transfer(address, [A, MAX], [B, MAX]), 409, "INSUFFICIENT_BALANCE");
    await expectRejected(() => transfer(address, [A, MAX], [A, MAX]), 409, "INSUFFICIENT_BALANCE");
    expect((await transfer(address, [A, MAX])).status).toBe(200);
  });

  it.each([SAMPLE_WALLET, SAMPLE_WALLET.toUpperCase().replace("0X", "0x")])(
    "자기 주소로는 보낼 수 없다: %s",
    async (self) => {
      await expectRejected(
        () => transfer(MINT_LEAF, [A, "1"], [self, "1"]), 400, "INVALID_BODY", "자기 주소로는 보낼 수 없습니다.",
      );
    },
  );

  it.each<[string, unknown]>([
    ["빈 목록", []],
    ["101줄", Array.from({ length: 101 }, () => ({ address: A, amount: "1" }))],
    ["수량 0", [{ address: A, amount: "0" }]],
    ["음수", [{ address: A, amount: "-1" }]],
    ["소수", [{ address: A, amount: "0.5" }]],
    ["숫자", [{ address: A, amount: 1 }]],
    ["79자리", [{ address: A, amount: "1" + "0".repeat(78) }]],
    ["잘못된 주소", [{ address: "0x1", amount: "1" }]],
    ["줄 안의 정하지 않은 필드", [{ address: A, amount: "1", memo: "x" }]],
  ])("%s은 INVALID_BODY다", async (_, recipients) => {
    await expectRejected(
      () => post(`/tokens/${MINT_LEAF}/transfers`, { recipients }), 400, "INVALID_BODY", DEFAULT_MESSAGE,
    );
  });

  it("한 번에 100줄, 누적 500개까지 합친 주소 수로 센다", async () => {
    const rows = (from: number) => Array.from({ length: 100 }, (_, i): [string, string] => [wallet(from + i), "1"]);
    expect(await (await transfer(MINT_LEAF, ...rows(1000))).json()).toMatchObject({ recipientCount: 100 });

    await setUsage("recipient_count", 499);
    await expectRejected(
      () => transfer(MINT_LEAF, [A, "1"], [B, "1"]), 429, "ACTION_LIMIT", "보낼 수 있는 주소 500개를 넘었습니다.",
    );
    expect((await transfer(MINT_LEAF, [A, "1"], [A, "1"])).status).toBe(200);
    expect((await usage())[2]).toBe(500);
  });

  it("오류를 정한 순서로 알린다", async () => {
    const huge: [string, string] = [A, MAX];
    await expectError(await transfer("0x1", [SAMPLE_WALLET, "1"]), 400, "INVALID_ADDRESS");
    await expectError(await transfer(UNKNOWN, huge), 404, "TOKEN_NOT_FOUND");
    await setUsage("recipient_count", 500);
    await expectError(await transfer(UNKNOWN, huge), 429, "ACTION_LIMIT", "보낼 수 있는 주소 500개를 넘었습니다.");
    await setUsage("action_count", 200);
    await expectRejected(
      () => transfer(UNKNOWN, huge), 429, "ACTION_LIMIT", "체험 공간의 실행 한도를 모두 사용했습니다.",
    );
  });
});

describe("권한 없애기", () => {
  it("없앤 권한은 다시 켤 수 없다", async () => {
    const res = await remove(`/tokens/${MINT_LEAF}/permissions/mintable`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body).toEqual({
      permissions: {
        mintable: false, burnable: true, freezable: true,
        blacklistable: true, recoverable: true, ownerChangeable: true,
      },
    });
    expect((await get(`/tokens/${MINT_LEAF}`)).permissions).toEqual(body.permissions);
    expect(await usage()).toEqual([1, 0, 0]);
    await expectRejected(
      () => remove(`/tokens/${MINT_LEAF}/permissions/mintable`), 409, "PERMISSION_ALREADY_REMOVED",
    );
  });

  it("권한 6개를 각각 없앨 수 있다", async () => {
    const { address, permissions } = await createToken();
    for (const name of Object.keys(permissions)) {
      permissions[name] = false;
      expect(await (await remove(`/tokens/${address}/permissions/${name}`)).json()).toEqual({ permissions });
    }
  });

  it("오류를 정한 순서로 알린다", async () => {
    await expectError(await remove("/tokens/0x1/permissions/nothing"), 400, "INVALID_ADDRESS");
    await expectError(await remove(`/tokens/${UNKNOWN}/permissions/nothing`), 404, "NOT_FOUND");
    await expectError(await remove(`/tokens/${UNKNOWN}/permissions/mintable`), 404, "TOKEN_NOT_FOUND");
    // Paper Boat은 basic이라 freezable이 처음부터 없지만, 소유자 확인이 먼저다.
    await expectRejected(() => remove(`/tokens/${PAPER_BOAT}/permissions/freezable`), 403, "NOT_TOKEN_OWNER");
    await expectError(await remove(`/tokens/${TINY_FOX}/permissions/mintable`), 409, "PERMISSION_ALREADY_REMOVED");
    await setUsage("action_count", 200);
    await expectRejected(() => remove(`/tokens/${MINT_LEAF}/permissions/mintable`), 429, "ACTION_LIMIT");
    await expectError(await remove(`/tokens/${UNKNOWN}/permissions/mintable`), 429, "ACTION_LIMIT");
  });
});

describe("소셜 링크 바꾸기", () => {
  const path = `/tokens/${MINT_LEAF}/social-links`;
  const website = { type: "website", url: "https://example.com/new" };
  const telegram = { type: "telegram", url: "https://example.com/telegram?a=1&b=<b>" };

  it("보낸 목록으로 전부 바꾸고 토큰과 런치패드 상세에 보인다", async () => {
    const before = (await get(`/tokens/${MINT_LEAF}`)).socialLinks;
    expect(before.map((link: any) => link.type)).toContain("website");
    expect(before.length).toBeGreaterThan(1);

    const res = await put(path, { socialLinks: [{ ...website, url: `  ${website.url} ` }, telegram] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ socialLinks: [website, telegram] });
    expect((await get(`/tokens/${MINT_LEAF}`)).socialLinks).toEqual([website, telegram]);
    expect((await get(`/launchpads/${MINT_LEAF}`)).socialLinks).toEqual([website, telegram]);
    expect(await usage()).toEqual([1, 0, 0]);
  });

  it("빈 배열이면 모두 지우고, 다시 넣을 수 있다", async () => {
    expect(await (await put(path, { socialLinks: [] })).json()).toEqual({ socialLinks: [] });
    expect((await get(`/tokens/${MINT_LEAF}`)).socialLinks).toEqual([]);
    expect((await put(path, { socialLinks: [website] })).status).toBe(200);
    expect((await put(path, { socialLinks: [website] })).status).toBe(200);
    expect((await get(`/tokens/${MINT_LEAF}`)).socialLinks).toEqual([website]);
    // 다른 토큰의 링크는 그대로다.
    expect((await get(`/tokens/${PAPER_BOAT}`)).socialLinks.length).toBeGreaterThan(0);
  });

  it("300자 주소를 받는다", async () => {
    const url = "https://example.com/".padEnd(300, "a");
    expect((await put(path, { socialLinks: [{ type: "x", url }] })).status).toBe(200);
  });

  it.each([
    "javascript:alert(1)",
    "http://example.com",
    "HTTPS://example.com",
    "https://",
    "https://exa mple.com",
    "https://example.com/\u0000",
    "https://example.com/a\nb",
    "",
    "https://example.com/".padEnd(301, "a"),
  ])("잘못된 주소는 이유를 알린다: %j", async (url) => {
    await expectRejected(
      () => put(path, { socialLinks: [website, { type: "x", url }] }), 400, "INVALID_BODY", LINK_MESSAGE,
    );
  });

  it.each<[string, unknown]>([
    ["같은 종류 두 번", [website, website]],
    ["모르는 종류", [{ ...website, type: "blog" }]],
    ["주소 없음", [{ type: "website" }]],
    ["링크 안의 정하지 않은 필드", [{ ...website, label: "x" }]],
  ])("%s은 INVALID_BODY다", async (_, socialLinks) => {
    await expectRejected(() => put(path, { socialLinks }), 400, "INVALID_BODY", DEFAULT_MESSAGE);
  });

  it("오류를 정한 순서로 알린다", async () => {
    const body = { socialLinks: [website] };
    await expectError(await put("/tokens/0x1/social-links", {}), 400, "INVALID_ADDRESS");
    await expectError(await put(`/tokens/${UNKNOWN}/social-links`, body), 404, "TOKEN_NOT_FOUND");
    await expectRejected(() => put(`/tokens/${PAPER_BOAT}/social-links`, body), 403, "NOT_TOKEN_OWNER");
    await setUsage("action_count", 200);
    await expectError(await put(`/tokens/${UNKNOWN}/social-links`, body), 429, "ACTION_LIMIT");
    await expectRejected(() => put(path, body), 429, "ACTION_LIMIT");
  });
});

describe("체험 공간 구분", () => {
  const requests: [string, string, unknown?][] = [
    ["POST", "/tokens", LEMON],
    ["POST", `/tokens/${MINT_LEAF}/transfers`, { recipients: [{ address: A, amount: "1" }] }],
    ["DELETE", `/tokens/${MINT_LEAF}/permissions/mintable`],
    ["PUT", `/tokens/${MINT_LEAF}/social-links`, { socialLinks: [] }],
  ];

  it.each(requests)("쿠키가 없거나 끝났으면 401이다: %s %s", async (method, path, body) => {
    const send = (headers: Record<string, string>) =>
      setup.app.request(`/api/workspace${path}`, {
        method,
        headers: { ...headers, ...(body !== undefined && { "Content-Type": "application/json" }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    await expectError(await send({}), 401, "WORKSPACE_REQUIRED");
    await expectError(await send({ Cookie: "__Host-workspace=unknown" }), 401, "WORKSPACE_REQUIRED");
    setup.clock.advance(86_400_000);
    await expectError(await send({ Cookie: visitor.cookie }), 401, "WORKSPACE_REQUIRED");
  });

  it("본문이 잘못되면 쿠키가 없어도 INVALID_BODY가 먼저다", async () => {
    const res = await setup.app.request("/api/workspace/tokens", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
    });
    await expectError(res, 400, "INVALID_BODY");
  });

  it("모든 동작을 실행해도 다른 방문자의 데이터는 그대로다", async () => {
    const other = visitor;
    const before = await snapshot();
    visitor = await createVisitor(setup.app);
    const { address } = await createToken();
    for (const [method, path, body] of requests) {
      expect((await visitor.request(`/api/workspace${path}`, { method, body })).ok, path).toBe(true);
    }
    visitor = other;
    expect(await snapshot()).toEqual(before);
    // 다른 방문자가 만든 토큰은 주소를 알아도 없는 토큰이다.
    await expectError(
      await post(`/tokens/${address}/transfers`, { recipients: [{ address: A, amount: "1" }] }), 404, "TOKEN_NOT_FOUND",
    );
    await expectError(await remove(`/tokens/${address}/permissions/mintable`), 404, "TOKEN_NOT_FOUND");
    await expectError(await put(`/tokens/${address}/social-links`, { socialLinks: [] }), 404, "TOKEN_NOT_FOUND");
  });
});

it("API 문서에 네 요청과 모든 오류 상태가 나온다", () => {
  const doc = openApiDocument(setup.app) as any;
  const statuses = (path: string, method: string) =>
    Object.keys(doc.paths[`/api/workspace/tokens${path}`][method].responses);
  expect(statuses("", "post")).toEqual(["201", "400", "401", "429", "500"]);
  expect(statuses("/{address}/transfers", "post")).toEqual(["200", "400", "401", "404", "409", "429", "500"]);
  expect(statuses("/{address}/permissions/{permission}", "delete")).toEqual(
    ["200", "400", "401", "403", "404", "409", "429", "500"],
  );
  expect(statuses("/{address}/social-links", "put")).toEqual(["200", "400", "401", "403", "404", "429", "500"]);
});
