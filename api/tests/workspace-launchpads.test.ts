import { sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openApiDocument } from "../src/app";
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

const BASE = "/api/workspace";
const NIGHT_OWL = "0xde30000000000000000000000000000000000003";
const BLUE_MARBLE = "0xde30000000000000000000000000000000000004";
const WAVE_POINT = "0xde30000000000000000000000000000000000006";
const HOUR = 3_600_000;
const UNIT = 10n ** 18n;
const FOX_BALANCE = 7_000_000n * UNIT;

let setup: Awaited<ReturnType<typeof createWorkspaceApp>>;
let visitor: Visitor;
beforeAll(async () => {
  setup = await createWorkspaceApp();
});
beforeEach(async () => {
  setup.clock.reset();
  visitor = await createVisitor(setup.app);
});

const post = (path: string, body?: unknown, by = visitor) =>
  by.request(`${BASE}${path}`, { method: "POST", body });
const get = async (path: string, by = visitor) => (await by.request(`${BASE}${path}`)).json();
const subscribe = (address: string, by = visitor) => post(`/launchpads/${address}/subscription`, undefined, by);
const buy = (address: string, quantity: unknown, by = visitor) =>
  post(`/launchpads/${address}/tickets`, { quantity }, by);
const create = (body: unknown, by = visitor) => post("/launchpads", body, by);

/** 방금 만든 체험 공간 */
const latest = sql`(SELECT max(id) FROM demo.workspaces)`;
const setWorkspace = (values: ReturnType<typeof sql>) =>
  setup.db.execute(sql`UPDATE demo.workspaces SET ${values} WHERE id = ${latest}`);

async function rows(schema: "demo" | "public") {
  const tables = ["tokens", "token_holders", "social_links", "launchpads"];
  if (schema === "demo") tables.push("workspaces", "participations");
  const result: Record<string, unknown> = {};
  for (const table of tables) {
    const mine =
      schema === "public" ? sql`true` : sql`${sql.raw(table === "workspaces" ? "id" : "workspace_id")} = ${latest}`;
    result[table] = (
      await setup.db.execute(sql`SELECT t::text AS row FROM ${sql.raw(`${schema}.${table}`)} t WHERE ${mine} ORDER BY 1`)
    ).rows;
  }
  return result;
}

/** 오류를 확인하고, 실패한 요청이 아무것도 바꾸지 않았는지 함께 본다. */
async function expectError(send: () => Response | Promise<Response>, status: number, code: string, message?: string) {
  const before = await rows("demo");
  const res = await send();
  const { error } = await res.json();
  expect([res.status, error.code]).toEqual([status, code]);
  if (message) expect(error.message).toBe(message);
  expect(await rows("demo")).toEqual(before);
}

/** 지금부터 몇 시간 뒤인지로 일정을 만든다. */
const scheduleAt = (hours: number[]) => {
  const [a, b, c, d, e, f, g] = hours.map((h) =>
    new Date(setup.clock.now().getTime() + h * HOUR).toISOString(),
  );
  return {
    subscriptionStartAt: a,
    subscriptionEndAt: b,
    ticketStartAt: c,
    ticketEndAt: d,
    lotteryStartAt: e,
    lotteryEndAt: f,
    redemptionAt: g,
  };
};
const launchpad = (changes: Record<string, unknown> = {}) => ({
  tokenAddress: TINY_FOX,
  description: "여우를 주제로 한 가상의 프로젝트입니다.",
  tokenPool: (100_000n * UNIT).toString(),
  targetAmountWei: (10n * UNIT).toString(),
  winningTickets: 100,
  schedule: scheduleAt([0, 2, 2, 4, 4, 5, 5]),
  ...changes,
});

describe("구독", () => {
  it("1,000포인트를 쓰고 구독자 수를 1 늘린다", async () => {
    const res = await subscribe(MINT_LEAF);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const participation = { subscribed: true, ticketCount: 0, ticketLimit: 30 };
    expect(await res.json()).toEqual({ points: 9000, subscriberCount: 129, participation });

    // 새로 조회해도 그대로 남아 있다.
    expect(await get(`/launchpads/${MINT_LEAF}`)).toMatchObject({ subscriberCount: 129, participation });
    const workspace = await get("");
    expect(workspace.points).toBe(9000);
    expect(workspace.usage.actions.used).toBe(1);
  });

  it("다른 방문자와 공용 샘플은 바뀌지 않는다", async () => {
    const shared = await rows("public");
    const other = await createVisitor(setup.app);
    const before = await rows("demo");
    await subscribe(MINT_LEAF);
    await buy(PAPER_BOAT, 3);
    expect((await create(launchpad())).status).toBe(201);
    expect(await rows("demo")).toEqual(before);
    expect(await rows("public")).toEqual(shared);
    expect((await get(`/launchpads/${MINT_LEAF}`, other)).participation.subscribed).toBe(false);
  });

  it("주소의 대소문자를 가리지 않는다", async () => {
    expect((await subscribe(MINT_LEAF.replace("de", "DE"))).status).toBe(200);
    expect((await get(`/launchpads/${MINT_LEAF}`)).participation.subscribed).toBe(true);
  });

  it("다시 구독하면 거절한다", async () => {
    await subscribe(MINT_LEAF);
    await expectError(() => subscribe(MINT_LEAF), 409, "ALREADY_SUBSCRIBED");
  });

  it("동시에 두 번 보내도 한 번만 반영한다", async () => {
    const responses = await Promise.all([subscribe(MINT_LEAF), subscribe(MINT_LEAF)]);
    expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);
    expect((await get("")).points).toBe(9000);
    expect((await get(`/launchpads/${MINT_LEAF}`)).subscriberCount).toBe(129);
  });

  it("포인트가 정확히 1,000이면 되고, 모자라면 거절한다", async () => {
    await setWorkspace(sql`points = 1000`);
    expect((await (await subscribe(MINT_LEAF)).json()).points).toBe(0);
    await expectError(() => subscribe(BLUE_MARBLE), 409, "INSUFFICIENT_POINTS");
    await setWorkspace(sql`points = 999`);
    await expectError(() => subscribe(BLUE_MARBLE), 409, "INSUFFICIENT_POINTS");
  });

  it("200번째 실행까지만 된다", async () => {
    await setWorkspace(sql`action_count = 199`);
    expect((await subscribe(MINT_LEAF)).status).toBe(200);
    await expectError(() => subscribe(BLUE_MARBLE), 429, "ACTION_LIMIT");
  });

  it("정한 순서로 오류를 알린다", async () => {
    await expectError(() => subscribe("0x1"), 400, "INVALID_ADDRESS");
    await expectError(() => setup.app.request(`${BASE}/launchpads/0x1/subscription`, { method: "POST" }), 400, "INVALID_ADDRESS");
    await expectError(() => setup.app.request(`${BASE}/launchpads/${UNKNOWN}/subscription`, { method: "POST" }), 401, "WORKSPACE_REQUIRED");
    await expectError(() => subscribe(TINY_FOX), 404, "LAUNCHPAD_NOT_FOUND");

    await setWorkspace(sql`points = 0`);
    // 이미 구독 > 진행 기간 > 포인트
    await expectError(() => subscribe(PAPER_BOAT), 409, "ALREADY_SUBSCRIBED");
    await expectError(() => subscribe(NIGHT_OWL), 409, "PHASE_CLOSED");
    await expectError(() => subscribe(MINT_LEAF), 409, "INSUFFICIENT_POINTS");
    await setWorkspace(sql`action_count = 200`);
    await expectError(() => subscribe(UNKNOWN), 429, "ACTION_LIMIT");
    await expectError(() => subscribe(PAPER_BOAT), 429, "ACTION_LIMIT");
    setup.clock.advance(24 * HOUR);
    await expectError(() => subscribe(MINT_LEAF), 401, "WORKSPACE_REQUIRED");
  });
});

describe("티켓 구매", () => {
  it("산 만큼 보유 티켓이 늘어난다", async () => {
    const res = await buy(PAPER_BOAT, 3);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ participation: { subscribed: true, ticketCount: 3, ticketLimit: 30 } });
    expect((await get(`/launchpads/${PAPER_BOAT}`)).participation.ticketCount).toBe(3);
    const workspace = await get("");
    expect(workspace.points).toBe(10_000);
    expect(workspace.usage.actions.used).toBe(1);
  });

  it("여러 번 나눠 사도 모두 30장까지다", async () => {
    await buy(PAPER_BOAT, 3);
    await expectError(() => buy(PAPER_BOAT, 28), 409, "TICKET_LIMIT");
    expect((await buy(PAPER_BOAT, 20)).status).toBe(200);
    expect((await (await buy(PAPER_BOAT, 7)).json()).participation.ticketCount).toBe(30);
    await expectError(() => buy(PAPER_BOAT, 1), 409, "TICKET_LIMIT");
  });

  it("한 번에 30장을 살 수 있고, 동시에 사도 한도를 넘지 않는다", async () => {
    const responses = await Promise.all([buy(PAPER_BOAT, 30), buy(PAPER_BOAT, 30)]);
    expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);
    expect((await get(`/launchpads/${PAPER_BOAT}`)).participation.ticketCount).toBe(30);
  });

  it.each([0, -1, 31, 1.5, "3", null, 1e300])("장수로 %s를 받지 않는다", async (quantity) => {
    await expectError(() => buy(PAPER_BOAT, quantity), 400, "INVALID_BODY", "입력한 내용을 확인해 주세요.");
  });

  it("정한 순서로 오류를 알린다", async () => {
    await expectError(() => buy("0x1", 0), 400, "INVALID_ADDRESS");
    const anonymous = (body: string) =>
      setup.app.request(`${BASE}/launchpads/${UNKNOWN}/tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
    await expectError(() => anonymous('{"quantity":0}'), 400, "INVALID_BODY");
    await expectError(() => anonymous('{"quantity":1}'), 401, "WORKSPACE_REQUIRED");
    await expectError(() => buy(TINY_FOX, 1), 404, "LAUNCHPAD_NOT_FOUND");
    // 진행 기간 > 구독 여부
    await expectError(() => buy(MINT_LEAF, 1), 409, "PHASE_CLOSED");
    await expectError(() => buy(NIGHT_OWL, 1), 409, "PHASE_CLOSED");
    await setup.db.execute(sql`DELETE FROM demo.participations WHERE workspace_id = ${latest}`);
    await expectError(() => buy(PAPER_BOAT, 30), 409, "NOT_SUBSCRIBED");
    await setWorkspace(sql`action_count = 200`);
    await expectError(() => buy(UNKNOWN, 1), 429, "ACTION_LIMIT");
  });

  it("실행 횟수를 다 쓰면 거절한다", async () => {
    await setWorkspace(sql`action_count = 199`);
    expect((await buy(PAPER_BOAT, 1)).status).toBe(200);
    await expectError(() => buy(PAPER_BOAT, 1), 429, "ACTION_LIMIT");
  });
});

describe("샘플 런치패드의 단계 경계", () => {
  // 단계 시작일이 어제가 되도록 옮겨지므로, 시작 다음 날 05:00이 지금(05:00)과 같아진다.
  it("구독 종료이자 티켓 시작인 시각에는 티켓만 살 수 있다", async () => {
    await setup.db.execute(sql`UPDATE demo.launchpads
      SET subscription_end_at = '2026-01-02T05:00:00Z', ticket_start_at = '2026-01-02T05:00:00Z'
      WHERE workspace_id = ${latest} AND token_address IN (${MINT_LEAF}, ${BLUE_MARBLE})`);
    setup.clock.advance(-1);
    expect((await subscribe(MINT_LEAF)).status).toBe(200);
    await expectError(() => buy(MINT_LEAF, 1), 409, "PHASE_CLOSED");
    setup.clock.advance(1);
    await expectError(() => subscribe(BLUE_MARBLE), 409, "PHASE_CLOSED");
    expect((await buy(MINT_LEAF, 1)).status).toBe(200);
  });

  it("티켓 종료 시각에는 살 수 없다", async () => {
    await setup.db.execute(sql`UPDATE demo.launchpads SET ticket_end_at = '2026-01-07T05:00:00Z'
      WHERE workspace_id = ${latest} AND token_address = ${PAPER_BOAT}`);
    setup.clock.advance(-1);
    expect((await buy(PAPER_BOAT, 1)).status).toBe(200);
    setup.clock.advance(1);
    await expectError(() => buy(PAPER_BOAT, 1), 409, "PHASE_CLOSED");
  });
});

describe("런치패드 만들기", () => {
  it("만든 내용이 상세, 목록, 토큰에 나오고 잔액이 줄어든다", async () => {
    const body = launchpad();
    const res = await create(body);
    expect(res.status).toBe(201);
    const created = await res.json();
    expect(created).toEqual({
      ...body,
      name: "Tiny Fox",
      symbol: "TFOX",
      imageUrl: null,
      ownerAddress: SAMPLE_WALLET,
      decimals: 18,
      totalSupply: (10_000_000n * UNIT).toString(),
      ticketPriceWei: "100000000000000000",
      tokenPriceWei: "100000000000000",
      subscriberCount: 0,
      socialLinks: [],
      participation: { subscribed: false, ticketCount: 0, ticketLimit: 30 },
    });
    expect(await get(`/launchpads/${TINY_FOX}`)).toEqual(created);
    expect((await get("/launchpads?q=fox")).items).toHaveLength(1);

    const left = (FOX_BALANCE - 100_000n * UNIT).toString();
    const token = await get(`/tokens/${TINY_FOX}`);
    expect(token.hasLaunchpad).toBe(true);
    expect(token.holders[0]).toMatchObject({ address: SAMPLE_WALLET, balance: left });
    const wallet = (await get("/wallet-tokens")).items as { address: string; balance: string }[];
    expect(wallet.find((item) => item.address === TINY_FOX)!.balance).toBe(left);
    expect((await get("")).usage.actions.used).toBe(1);
  });

  it("만든 런치패드를 시간에 맞춰 구독하고 티켓을 산다", async () => {
    await create(launchpad({ schedule: scheduleAt([1, 2, 3, 4, 4, 5, 5]) }));
    setup.clock.advance(HOUR - 1);
    await expectError(() => subscribe(TINY_FOX), 409, "PHASE_CLOSED");
    setup.clock.advance(1);
    expect(await (await subscribe(TINY_FOX)).json()).toMatchObject({ points: 9000, subscriberCount: 1 });
    setup.clock.advance(2 * HOUR - 1);
    await expectError(() => buy(TINY_FOX, 1), 409, "PHASE_CLOSED");
    setup.clock.advance(1);
    expect((await buy(TINY_FOX, 1)).status).toBe(200);
    setup.clock.advance(HOUR - 1);
    expect((await buy(TINY_FOX, 1)).status).toBe(200);
    setup.clock.advance(1);
    await expectError(() => buy(TINY_FOX, 1), 409, "PHASE_CLOSED");
  });

  it("구독 종료 시각에는 구독할 수 없고, 구독하지 않으면 티켓을 살 수 없다", async () => {
    await create(launchpad());
    setup.clock.advance(2 * HOUR);
    await expectError(() => subscribe(TINY_FOX), 409, "PHASE_CLOSED");
    await expectError(() => buy(TINY_FOX, 1), 409, "NOT_SUBSCRIBED");
  });

  it("잔액 전부를 판매할 수 있고, 하나라도 많으면 거절한다", async () => {
    const pool = (amount: bigint) => launchpad({ winningTickets: 1, tokenPool: amount.toString() });
    await expectError(() => create(pool(FOX_BALANCE + 1n)), 409, "INSUFFICIENT_BALANCE");
    await expectError(() => create(pool(10n ** 78n - 1n)), 409, "INSUFFICIENT_BALANCE");
    expect((await create(pool(FOX_BALANCE))).status).toBe(201);
    const holders = (await get(`/tokens/${TINY_FOX}`)).holders as { address: string }[];
    expect(holders.some((holder) => holder.address === SAMPLE_WALLET)).toBe(false);
  });

  it("주소는 대소문자를 가리지 않고, 설명은 앞뒤 공백을 지우고 태그도 그대로 저장한다", async () => {
    const res = await create(
      launchpad({
        tokenAddress: TINY_FOX.replace("de", "DE"),
        description: `  <b>${"가".repeat(993)}</b>  `,
      }),
    );
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({
      tokenAddress: TINY_FOX,
      description: `<b>${"가".repeat(993)}</b>`,
    });
  });

  it("가장 큰 숫자도 저장한다", async () => {
    const winningTickets = 2_147_483_647;
    const targetAmountWei = (((10n ** 78n - 1n) / BigInt(winningTickets)) * BigInt(winningTickets)).toString();
    const res = await create(
      launchpad({ winningTickets, targetAmountWei, tokenPool: String(winningTickets) }),
    );
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ winningTickets, targetAmountWei });
  });

  it("되돌리면 만든 런치패드가 사라진다", async () => {
    await create(launchpad());
    await post("/reset");
    await expectError(() => subscribe(TINY_FOX), 404, "LAUNCHPAD_NOT_FOUND");
  });

  it("동시에 두 번 만들어도 하나만 만들고 잔액도 한 번만 뺀다", async () => {
    const responses = await Promise.all([create(launchpad()), create(launchpad())]);
    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    expect((await get(`/tokens/${TINY_FOX}`)).holders[0].balance).toBe((FOX_BALANCE - 100_000n * UNIT).toString());
  });

  it("구독 시작은 정확히 1시간 전까지 된다", async () => {
    const early = scheduleAt([-1, 2, 2, 4, 4, 5, 5]);
    setup.clock.advance(1);
    const message = "구독 시작 시간이 너무 이릅니다.";
    await expectError(() => create(launchpad({ schedule: early })), 400, "INVALID_BODY", message);
    setup.clock.advance(-1);
    expect((await create(launchpad({ schedule: early }))).status).toBe(201);
  });

  it.each([
    [[2, 2, 2, 4, 4, 5, 5]],
    [[0, 3, 2, 4, 4, 5, 5]],
    [[0, 2, 4, 4, 4, 5, 5]],
    [[0, 2, 2, 5, 4, 6, 6]],
    [[0, 2, 2, 4, 5, 5, 5]],
    [[0, 2, 2, 4, 4, 6, 5]],
  ])("순서가 맞지 않는 일정을 거절한다: %j", async (hours) => {
    const body = launchpad({ schedule: scheduleAt(hours) });
    await expectError(() => create(body), 400, "INVALID_BODY", "일정의 순서를 확인해 주세요.");
  });

  it.each([
    ["tokenPool", "판매 수량은 당첨 티켓 수로 나누어떨어져야 합니다."],
    ["targetAmountWei", "목표 금액은 당첨 티켓 수로 나누어떨어져야 합니다."],
  ])("%s가 나누어떨어지지 않으면 이유를 알린다", async (field, message) => {
    await expectError(() => create(launchpad({ [field]: "101" })), 400, "INVALID_BODY", message);
  });

  it.each([
    ["tokenAddress", "0x1"],
    ["description", "   "],
    ["description", "가".repeat(1001)],
    ["description", "널\u0000문자"],
    ["tokenPool", "0"],
    ["tokenPool", "-100"],
    ["tokenPool", "0100"],
    ["tokenPool", "abc"],
    ["tokenPool", 100],
    ["tokenPool", `1${"0".repeat(78)}`],
    ["targetAmountWei", "0"],
    ["targetAmountWei", "1.5"],
    ["targetAmountWei", `1${"0".repeat(78)}`],
    ["winningTickets", 0],
    ["winningTickets", -1],
    ["winningTickets", 1.5],
    ["winningTickets", "100"],
    ["winningTickets", 2_147_483_648],
    ["winningTickets", 1e300],
    ["schedule", {}],
    ["schedule", null],
    ["extra", 1],
  ])("%s 값이 잘못되면 거절한다 (%j)", async (field, value) => {
    const body = launchpad({ [field]: value });
    await expectError(() => create(body), 400, "INVALID_BODY", "입력한 내용을 확인해 주세요.");
  });

  it("일정의 시각 형식과 정하지 않은 필드도 확인한다", async () => {
    const schedule = scheduleAt([0, 2, 2, 4, 4, 5, 5]);
    for (const wrong of [{ redemptionAt: "2026-12-32" }, { redemptionAt: "내일" }, { extra: "1" }]) {
      const body = launchpad({ schedule: { ...schedule, ...wrong } });
      await expectError(() => create(body), 400, "INVALID_BODY", "입력한 내용을 확인해 주세요.");
    }
  });

  it("정한 순서로 오류를 알린다", async () => {
    const tooMany = (tokenAddress: string) =>
      launchpad({ tokenAddress, tokenPool: (10n ** 60n).toString() });
    const anonymous = (body: unknown) =>
      setup.app.request(`${BASE}/launchpads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    await expectError(() => anonymous({}), 400, "INVALID_BODY");
    await expectError(() => anonymous(launchpad()), 401, "WORKSPACE_REQUIRED");
    await expectError(() => create(tooMany(UNKNOWN)), 404, "TOKEN_NOT_FOUND");
    await expectError(() => create(tooMany(WAVE_POINT)), 403, "NOT_TOKEN_OWNER");
    await expectError(() => create(tooMany(PAPER_BOAT)), 403, "NOT_TOKEN_OWNER");
    await expectError(() => create(tooMany(MINT_LEAF)), 409, "LAUNCHPAD_EXISTS");
    await expectError(() => create(tooMany(TINY_FOX)), 409, "INSUFFICIENT_BALANCE");
    await setWorkspace(sql`action_count = 200`);
    await expectError(() => create(tooMany(UNKNOWN)), 429, "ACTION_LIMIT");
    await expectError(() => create(launchpad()), 429, "ACTION_LIMIT");
  });
});

describe.each([
  ["런치패드 만들기", "/launchpads", () => launchpad()],
  ["티켓 구매", `/launchpads/${PAPER_BOAT}/tickets`, () => ({ quantity: 1 })],
])("%s 본문 형식", (_, path, body) => {
  const send = (init: { type?: string; body?: string }) =>
    setup.app.request(`${BASE}${path}`, {
      method: "POST",
      headers: { Cookie: visitor.cookie, ...(init.type && { "Content-Type": init.type }) },
      body: init.body,
    });

  it("JSON이 아니거나, 깨졌거나, 없거나, 필드가 더 있으면 거절한다", async () => {
    const valid = JSON.stringify(body());
    const wrong = [
      { type: "text/plain", body: valid },
      { type: "application/x-www-form-urlencoded", body: valid },
      { body: valid },
      { type: "application/json", body: "{" },
      { type: "application/json", body: "" },
      { type: "application/json", body: "null" },
      { type: "application/json", body: "[]" },
      { type: "application/json" },
      {},
      { type: "application/json", body: JSON.stringify({ ...body(), workspaceId: 1 }) },
    ];
    for (const init of wrong) await expectError(() => send(init), 400, "INVALID_BODY");
  });
});

it("API 문서에 세 요청의 본문과 모든 오류 상태가 있다", () => {
  const { paths } = openApiDocument(setup.app);
  const operation = (path: string) => paths[`${BASE}/launchpads${path}`]!.post!;
  const statuses = (path: string) => Object.keys(operation(path).responses);
  expect(statuses("")).toEqual(["201", "400", "401", "403", "404", "409", "429", "500"]);
  expect(statuses("/{address}/subscription")).toEqual(["200", "400", "401", "404", "409", "429", "500"]);
  expect(statuses("/{address}/tickets")).toEqual(["200", "400", "401", "404", "409", "429", "500"]);
  expect(operation("").requestBody).toMatchObject({ required: true });
  expect(operation("/{address}/tickets").requestBody).toMatchObject({ required: true });
  expect(operation("/{address}/subscription").requestBody).toBeUndefined();
});
