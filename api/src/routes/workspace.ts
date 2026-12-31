import { createRoute, z, type OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import { LIMITS } from "../db/demo-schema";
import { findLaunchpads, findTokens, findWalletTokens } from "../db/queries";
import type { Db } from "../db/schema";
import {
  createWorkspace,
  findParticipation,
  findWorkspace,
  resetWorkspace,
  workspaceSource,
  type Atomic,
  type Visitor,
} from "../db/workspace";
import { ApiError, errorDoc } from "../errors";
import {
  addressParam,
  LaunchpadDetail,
  LaunchpadList,
  searchQuery,
  TokenDetail,
  TokenList,
  WalletTokenList,
} from "../schemas";
import { loadLaunchpadDetail, toLaunchpadSummary } from "./launchpads";
import { loadTokenDetail, toTokenSummary } from "./tokens";

const COOKIE = "__Host-workspace";
export const SAMPLE_WALLET = "0xde300000000000000000000000000000000000ff";
const MINT_LEAF = "0xde30000000000000000000000000000000000001";

export interface WorkspaceDeps {
  db: Db;
  atomic: Atomic;
  now: () => Date;
  allowCreate: (c: Context) => Promise<boolean>;
}

async function hash(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/** 쿠키가 없어도 값은 돌려준다. 공간이 있는지는 DB에서 함께 확인한다. */
export const visitorOf = async (c: Context, now: Date): Promise<Visitor> => ({
  tokenHash: await hash(getCookie(c, COOKIE) ?? ""),
  now,
});

export async function requireWorkspace(db: Db, visitor: Visitor) {
  const workspace = await findWorkspace(db, visitor);
  if (!workspace) throw new ApiError("WORKSPACE_REQUIRED");
  return workspace;
}

/** 쓰기가 반영되지 않았을 때 이유를 찾는 첫 단계. 공간과 실행 횟수를 먼저 확인한다. */
export async function requireActionable(db: Db, visitor: Visitor) {
  const workspace = await requireWorkspace(db, visitor);
  if (workspace.actionCount >= LIMITS.actions) throw new ApiError("ACTION_LIMIT");
  return workspace;
}

const usage = (limit: number) =>
  z.object({
    used: z.int().min(0).openapi({ example: 0 }),
    limit: z.int().openapi({ example: limit }),
  });

export const WorkspaceState = z
  .object({
    points: z.int().min(0).openapi({ example: 10_000 }),
    expiresAt: z.iso.datetime().openapi({ example: "2027-01-01T05:00:00.000Z" }),
    usage: z.object({
      actions: usage(LIMITS.actions),
      createdTokens: usage(LIMITS.createdTokens),
      recipients: usage(LIMITS.recipients),
    }),
  })
  .openapi("Workspace");

type WorkspaceRow = Awaited<ReturnType<typeof requireWorkspace>>;
const toState = (row: WorkspaceRow): z.infer<typeof WorkspaceState> => ({
  points: row.points,
  expiresAt: row.expiresAt.toISOString(),
  usage: {
    actions: { used: row.actionCount, limit: LIMITS.actions },
    createdTokens: { used: row.tokenCount, limit: LIMITS.createdTokens },
    recipients: { used: row.recipientCount, limit: LIMITS.recipients },
  },
});

export const Participation = z
  .object({
    subscribed: z.boolean().openapi({ example: true }),
    ticketCount: z.int().min(0).max(LIMITS.tickets).openapi({ example: 3 }),
    ticketLimit: z.int().openapi({ example: LIMITS.tickets }),
  })
  .openapi("Participation");

export const WorkspaceLaunchpadDetail = LaunchpadDetail.extend({
  participation: Participation,
}).openapi("WorkspaceLaunchpadDetail");

export async function loadParticipation(
  db: Db,
  visitor: Visitor,
  address: string,
): Promise<z.infer<typeof Participation>> {
  const row = await findParticipation(db, visitor, address);
  return {
    subscribed: row !== undefined,
    ticketCount: row?.ticketCount ?? 0,
    ticketLimit: LIMITS.tickets,
  };
}

export const loadWorkspaceLaunchpad = async (db: Db, visitor: Visitor, address: string) => {
  const [detail, participation] = await Promise.all([
    loadLaunchpadDetail(db, address, visitor.now, workspaceSource(visitor)),
    loadParticipation(db, visitor, address),
  ]);
  return { ...detail, participation };
};

export const TAG = "체험 공간";
export const json = <T extends z.ZodType>(description: string, schema: T) => ({
  description,
  content: { "application/json": { schema } },
});
export const commonErrors = {
  401: errorDoc("WORKSPACE_REQUIRED", "체험 공간이 없거나 끝남"),
  500: errorDoc("INTERNAL_ERROR", "서버 오류"),
};
export const tokenParam = addressParam("토큰 주소.", MINT_LEAF);

const createRouteDef = createRoute({
  method: "post",
  path: "/api/workspace",
  operationId: "createWorkspace",
  tags: [TAG],
  summary: "체험 공간 만들기",
  description:
    "공용 샘플을 복사한 24시간짜리 공간을 만들고 쿠키를 줍니다. 유효한 쿠키가 있으면 지금 상태를 반환합니다.",
  responses: {
    200: json("이미 있는 체험 공간", WorkspaceState),
    201: json("새로 만든 체험 공간", WorkspaceState),
    429: errorDoc("RATE_LIMITED", "요청이 너무 많음"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
    503: errorDoc("WORKSPACE_FULL", "체험 공간이 가득 참"),
  },
});

const stateRoute = createRoute({
  method: "get",
  path: "/api/workspace",
  operationId: "getWorkspace",
  tags: [TAG],
  summary: "포인트와 사용량 조회",
  responses: { 200: json("체험 공간", WorkspaceState), ...commonErrors },
});

const resetRoute = createRoute({
  method: "post",
  path: "/api/workspace/reset",
  operationId: "resetWorkspace",
  tags: [TAG],
  summary: "처음 상태로 되돌리기",
  description: "포인트와 모든 데이터를 시작 상태로 되돌립니다. 끝나는 시각과 사용량은 유지합니다.",
  responses: {
    200: json("되돌린 체험 공간", WorkspaceState),
    429: errorDoc("ACTION_LIMIT", "실행 한도를 모두 사용함"),
    ...commonErrors,
  },
});

const tokenListRoute = createRoute({
  method: "get",
  path: "/api/workspace/tokens",
  operationId: "listWorkspaceTokens",
  tags: [TAG],
  summary: "토큰 목록 조회",
  request: { query: searchQuery("이름, 심볼, 주소의 일부.", "mint") },
  responses: {
    200: json("토큰 목록", TokenList),
    400: errorDoc("INVALID_QUERY", "검색어가 잘못됨"),
    ...commonErrors,
  },
});

const tokenDetailRoute = createRoute({
  method: "get",
  path: "/api/workspace/tokens/{address}",
  operationId: "getWorkspaceToken",
  tags: [TAG],
  summary: "토큰 상세 조회",
  request: { params: tokenParam },
  responses: {
    200: json("토큰 상세", TokenDetail),
    400: errorDoc("INVALID_ADDRESS", "주소 형식이 잘못됨"),
    404: errorDoc("TOKEN_NOT_FOUND", "토큰을 찾을 수 없음"),
    ...commonErrors,
  },
});

const launchpadListRoute = createRoute({
  method: "get",
  path: "/api/workspace/launchpads",
  operationId: "listWorkspaceLaunchpads",
  tags: [TAG],
  summary: "런치패드 목록 조회",
  request: { query: searchQuery("토큰 이름이나 심볼의 일부.", "mleaf") },
  responses: {
    200: json("런치패드 목록", LaunchpadList),
    400: errorDoc("INVALID_QUERY", "검색어가 잘못됨"),
    ...commonErrors,
  },
});

const launchpadDetailRoute = createRoute({
  method: "get",
  path: "/api/workspace/launchpads/{address}",
  operationId: "getWorkspaceLaunchpad",
  tags: [TAG],
  summary: "런치패드 상세와 참여 상태 조회",
  request: { params: tokenParam },
  responses: {
    200: json("런치패드 상세", WorkspaceLaunchpadDetail),
    400: errorDoc("INVALID_ADDRESS", "주소 형식이 잘못됨"),
    404: errorDoc("LAUNCHPAD_NOT_FOUND", "런치패드를 찾을 수 없음"),
    ...commonErrors,
  },
});

const walletTokensRoute = createRoute({
  method: "get",
  path: "/api/workspace/wallet-tokens",
  operationId: "listWorkspaceWalletTokens",
  tags: [TAG],
  summary: "샘플 지갑의 보유 토큰 조회",
  responses: { 200: json("보유 토큰 목록", WalletTokenList), ...commonErrors },
});

export function workspaceRoutes(app: OpenAPIHono, { db, atomic, now, allowCreate }: WorkspaceDeps) {
  app.openapi(createRouteDef, async (c) => {
    if (!(await allowCreate(c))) throw new ApiError("RATE_LIMITED");

    const current = now();
    const existing = await findWorkspace(db, await visitorOf(c, current));
    if (existing) return c.json(toState(existing), 200);

    const token = randomToken();
    const visitor = { tokenHash: await hash(token), now: current };
    if (!(await createWorkspace(atomic, visitor))) throw new ApiError("WORKSPACE_FULL");
    setCookie(c, COOKIE, token, {
      httpOnly: true,
      maxAge: 86_400,
      path: "/",
      sameSite: "Strict",
      secure: true,
    });
    return c.json(toState(await requireWorkspace(db, visitor)), 201);
  });

  app.openapi(stateRoute, async (c) =>
    c.json(toState(await requireWorkspace(db, await visitorOf(c, now()))), 200),
  );

  app.openapi(resetRoute, async (c) => {
    const visitor = await visitorOf(c, now());
    const done = await resetWorkspace(atomic, visitor);
    const workspace = await requireWorkspace(db, visitor);
    if (!done) throw new ApiError("ACTION_LIMIT");
    return c.json(toState(workspace), 200);
  });

  /** 공간 확인과 조회를 동시에 보낸다. 공간이 없으면 조회 결과와 관계없이 401이다. */
  async function read<T>(c: Context, load: (visitor: Visitor) => Promise<T>) {
    const visitor = await visitorOf(c, now());
    const [workspace, loaded] = await Promise.allSettled([requireWorkspace(db, visitor), load(visitor)]);
    if (workspace.status === "rejected") throw workspace.reason;
    if (loaded.status === "rejected") throw loaded.reason;
    return loaded.value;
  }

  app.openapi(tokenListRoute, async (c) => {
    const rows = await read(c, (v) => findTokens(db, c.req.valid("query").q, workspaceSource(v)));
    return c.json({ items: rows.map(toTokenSummary) }, 200);
  });

  app.openapi(tokenDetailRoute, async (c) => {
    const { address } = c.req.valid("param");
    return c.json(await read(c, (v) => loadTokenDetail(db, address, workspaceSource(v))), 200);
  });

  app.openapi(launchpadListRoute, async (c) => {
    const current = now();
    const rows = await read(c, (v) => findLaunchpads(db, c.req.valid("query").q, workspaceSource(v)));
    return c.json({ items: rows.map((row) => toLaunchpadSummary(row, current)) }, 200);
  });

  app.openapi(launchpadDetailRoute, async (c) => {
    const { address } = c.req.valid("param");
    return c.json(await read(c, (v) => loadWorkspaceLaunchpad(db, v, address)), 200);
  });

  app.openapi(walletTokensRoute, async (c) => {
    const rows = await read(c, (v) => findWalletTokens(db, SAMPLE_WALLET, workspaceSource(v)));
    return c.json(
      {
        items: rows.map(({ token, balance }) => ({
          ...toTokenSummary(token),
          balance: balance.toString(),
        })),
      },
      200,
    );
  });
}
