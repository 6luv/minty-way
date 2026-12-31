import { sql } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { LaunchpadDetail, LaunchpadList, TokenDetail, TokenList, WalletTokenList } from "../src/schemas";
import { createVisitor, createWorkspaceApp, MINT_LEAF, PAPER_BOAT, UNKNOWN, type Visitor } from "./helpers";

type Setup = Awaited<ReturnType<typeof createWorkspaceApp>>;
let setup: Setup;
beforeAll(async () => {
  setup = await createWorkspaceApp();
});
beforeEach(() => setup.clock.reset());

const START = {
  points: 10_000,
  usage: {
    actions: { used: 0, limit: 200 },
    createdTokens: { used: 0, limit: 5 },
    recipients: { used: 0, limit: 500 },
  },
};

describe("체험 공간 만들기", () => {
  it("처음 온 방문자에게 쿠키와 시작 상태를 준다", async () => {
    const res = await setup.app.request("/api/workspace", { method: "POST" });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      ...START,
      expiresAt: new Date(setup.clock.now().getTime() + 86_400_000).toISOString(),
    });
    const cookie = res.headers.get("Set-Cookie")!;
    expect(cookie).toMatch(/^__Host-workspace=[\w-]{43};/);
    for (const part of ["Max-Age=86400", "Path=/", "HttpOnly", "Secure", "SameSite=Strict"]) {
      expect(cookie).toContain(part);
    }
  });

  it("쿠키 값을 DB에 그대로 저장하지 않는다", async () => {
    const visitor = await createVisitor(setup.app);
    const { rows } = await setup.db.execute(sql`SELECT token_hash FROM demo.workspaces`);
    expect(JSON.stringify(rows)).not.toContain(visitor.cookie.split("=")[1]);
  });

  it("유효한 쿠키가 있으면 새로 만들지 않는다", async () => {
    const visitor = await createVisitor(setup.app);
    const res = await visitor.request("/api/workspace", { method: "POST" });
    expect(res.status).toBe(200);
    expect(res.headers.get("Set-Cookie")).toBeNull();
  });

  it("체험 공간이 가득 차면 만들지 않고, 끝난 공간은 세지 않는다", async () => {
    const full = await createWorkspaceApp();
    await full.db.execute(sql`INSERT INTO demo.workspaces (token_hash, created_at, expires_at)
      SELECT lpad(i::text, 64, '0'), ${full.clock.now().toISOString()}::timestamptz,
        ${full.clock.now().toISOString()}::timestamptz + interval '1 hour' FROM generate_series(1, 500) i`);
    const res = await full.app.request("/api/workspace", { method: "POST" });
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("WORKSPACE_FULL");
    expect(res.headers.get("Set-Cookie")).toBeNull();
    expect((await full.app.request("/api/tokens")).status).toBe(200);

    full.clock.advance(3_600_000);
    expect((await full.app.request("/api/workspace", { method: "POST" })).status).toBe(201);
  });

  it("요청 제한에 걸리면 429로 알린다", async () => {
    const limited = await createWorkspaceApp({ allowCreate: async () => false });
    const res = await limited.app.request("/api/workspace", { method: "POST" });
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe("RATE_LIMITED");
  });
});

describe("체험 공간 조회", () => {
  let visitor: Visitor;
  beforeEach(async () => {
    visitor = await createVisitor(setup.app);
  });

  it.each([
    ["/api/tokens", "/api/workspace/tokens", TokenList],
    ["/api/tokens?q=mint", "/api/workspace/tokens?q=mint", TokenList],
    [`/api/tokens/${MINT_LEAF}`, `/api/workspace/tokens/${MINT_LEAF}`, TokenDetail],
    ["/api/launchpads", "/api/workspace/launchpads", LaunchpadList],
    ["/api/launchpads?q=owl", "/api/workspace/launchpads?q=owl", LaunchpadList],
    [`/api/launchpads/${MINT_LEAF}`, `/api/workspace/launchpads/${MINT_LEAF}`, LaunchpadDetail],
    ["/api/wallets/0xde300000000000000000000000000000000000ff/tokens", "/api/workspace/wallet-tokens", WalletTokenList],
  ])("%s와 같은 샘플로 시작한다", async (shared, own, schema) => {
    const { participation: _, ...body } = await (await visitor.request(own)).json();
    expect(body).toEqual(await (await setup.app.request(shared)).json());
    expect(schema.strict().safeParse(body).error).toBeUndefined();
  });

  it("티켓 구매 단계인 샘플은 이미 구독한 상태다", async () => {
    const participation = async (address: string) =>
      (await (await visitor.request(`/api/workspace/launchpads/${address}`)).json()).participation;
    expect(await participation(PAPER_BOAT)).toEqual({ subscribed: true, ticketCount: 0, ticketLimit: 30 });
    expect(await participation(MINT_LEAF)).toEqual({ subscribed: false, ticketCount: 0, ticketLimit: 30 });
  });

  it("다른 방문자의 변경이 보이지 않는다", async () => {
    const other = await createVisitor(setup.app);
    await setup.db.execute(sql`UPDATE demo.tokens SET name = 'Changed'
      WHERE address = ${MINT_LEAF} AND workspace_id = (SELECT max(id) FROM demo.workspaces)`);
    const name = async (v: Visitor) =>
      (await (await v.request(`/api/workspace/tokens/${MINT_LEAF}`)).json()).name;
    expect(await name(other)).toBe("Changed");
    expect(await name(visitor)).toBe("Mint Leaf");
  });

  it("모든 응답이 캐시되지 않는다", async () => {
    for (const path of ["", "/tokens", `/tokens/${UNKNOWN}`, "/tokens/0x1"]) {
      const res = await visitor.request(`/api/workspace${path}`);
      expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    }
    expect((await setup.app.request("/api/tokens")).headers.get("Cache-Control")).toBe("public, max-age=60");
  });

  it.each([
    ["/tokens/0x1", 400, "INVALID_ADDRESS"],
    [`/tokens?q=${"a".repeat(101)}`, 400, "INVALID_QUERY"],
    [`/tokens/${UNKNOWN}`, 404, "TOKEN_NOT_FOUND"],
    [`/launchpads/${UNKNOWN}`, 404, "LAUNCHPAD_NOT_FOUND"],
    ["/nothing", 404, "NOT_FOUND"],
  ])("%s는 %i로 응답한다", async (path, status, code) => {
    const res = await visitor.request(`/api/workspace${path}`);
    expect(res.status).toBe(status);
    expect((await res.json()).error.code).toBe(code);
  });

  it.each(["", "/tokens", `/tokens/${MINT_LEAF}`, "/launchpads", `/launchpads/${MINT_LEAF}`, "/wallet-tokens"])(
    "쿠키가 없거나, 모르거나, 끝났으면 같은 401을 준다: %s",
    async (path) => {
      const url = `/api/workspace${path}`;
      const responses = [
        await setup.app.request(url),
        await setup.app.request(url, { headers: { Cookie: "__Host-workspace=unknown" } }),
      ];
      setup.clock.advance(86_400_000);
      responses.push(await visitor.request(url));
      const bodies = await Promise.all(responses.map((res) => res.json()));
      expect(responses.map((res) => res.status)).toEqual([401, 401, 401]);
      expect(bodies[0].error.code).toBe("WORKSPACE_REQUIRED");
      expect(bodies[1]).toEqual(bodies[0]);
      expect(bodies[2]).toEqual(bodies[0]);
    },
  );
});

describe("되돌리기", () => {
  it("시작 상태로 돌아가고 기간과 사용량은 유지한다", async () => {
    const visitor = await createVisitor(setup.app);
    const before = await (await visitor.request("/api/workspace")).json();
    await setup.db.execute(sql`UPDATE demo.workspaces SET points = 1, action_count = 7, token_count = 5,
      recipient_count = 9 WHERE id = (SELECT max(id) FROM demo.workspaces)`);
    await setup.db.execute(sql`DELETE FROM demo.social_links WHERE workspace_id = (SELECT max(id) FROM demo.workspaces)`);
    await setup.db.execute(sql`UPDATE demo.tokens SET name = 'Changed' WHERE workspace_id = (SELECT max(id) FROM demo.workspaces)`);

    const res = await visitor.request("/api/workspace/reset", { method: "POST" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ...before,
      usage: { ...START.usage, actions: { used: 8, limit: 200 }, recipients: { used: 9, limit: 500 } },
    });
    expect(await (await visitor.request(`/api/workspace/tokens/${MINT_LEAF}`)).json()).toEqual(
      await (await setup.app.request(`/api/tokens/${MINT_LEAF}`)).json(),
    );
  });

  it("실행 횟수를 다 쓰면 거절하고 아무것도 바꾸지 않는다", async () => {
    const visitor = await createVisitor(setup.app);
    await setup.db.execute(sql`UPDATE demo.workspaces SET points = 1, action_count = 200 WHERE id = (SELECT max(id) FROM demo.workspaces)`);
    await setup.db.execute(sql`DELETE FROM demo.social_links WHERE workspace_id = (SELECT max(id) FROM demo.workspaces)`);
    const res = await visitor.request("/api/workspace/reset", { method: "POST" });
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe("ACTION_LIMIT");
    const token = await (await visitor.request(`/api/workspace/tokens/${MINT_LEAF}`)).json();
    expect(token.socialLinks).toEqual([]);
  });

  it("체험 공간이 없으면 401을 준다", async () => {
    expect((await setup.app.request("/api/workspace/reset", { method: "POST" })).status).toBe(401);
  });
});

it("공용 조회 주소는 계속 조회만 받는다", async () => {
  const res = await setup.app.request("/api/tokens", { method: "POST" });
  expect(res.status).toBe(405);
});

it("끝난 체험 공간만 지운다", async () => {
  const { deleteExpiredWorkspaces } = await import("../src/db/workspace");
  const own = await createWorkspaceApp();
  await createVisitor(own.app);
  own.clock.advance(3_600_000);
  await createVisitor(own.app);
  await deleteExpiredWorkspaces(own.db, new Date(own.clock.now().getTime() + 82_800_000));
  const count = async (table: string) =>
    (await own.db.execute(sql`SELECT count(DISTINCT ${sql.raw(table === "workspaces" ? "id" : "workspace_id")})::int AS n FROM demo.${sql.raw(table)}`)).rows[0]!.n;
  for (const table of ["workspaces", "tokens", "token_holders", "social_links", "launchpads", "participations"]) {
    expect(await count(table), table).toBe(1);
  }
});
