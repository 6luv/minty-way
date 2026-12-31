import { createRoute, z, type OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { syncTransaction } from "../chain/sync";
import type { Rpc } from "../chain/rpc";
import type { Atomic } from "../db/atomic";
import type { Db } from "../db/schema";
import { ApiError, errorDoc } from "../errors";
import { Address } from "../schemas";

export interface WriteDeps {
  db: Db;
  atomic: Atomic;
  rpc: Rpc;
  now: () => Date;
  /** 한 사람이 요청을 몰아서 보내는 것을 줄인다. */
  allowWrite: (c: Context) => Promise<boolean>;
}

const Body = z
  .strictObject({
    hash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/)
      .openapi({ example: `0x${"ab".repeat(32)}` }),
    description: z.string().max(2000).optional().openapi({
      description: "런치패드를 연 거래일 때 화면에 보일 설명",
      example: "레몬차를 나누는 프로젝트입니다.",
    }),
  })
  .openapi("TransactionRequest");

const Result = z
  .object({
    status: z.enum(["pending", "confirmed", "failed"]).openapi({ example: "confirmed" }),
    tokenAddress: Address.nullable().openapi({
      description: "배포한 토큰이나 판매를 연 토큰. 다른 거래이면 null",
    }),
  })
  .openapi("TransactionResult");

const syncRoute = createRoute({
  method: "post",
  path: "/api/transactions",
  operationId: "syncTransaction",
  tags: ["거래"],
  summary: "끝난 거래 반영",
  description:
    "Sepolia에서 거래를 확인하고 관련된 토큰과 런치패드를 다시 읽어 저장합니다. 여러 번 보내도 결과가 같습니다.",
  request: { body: { required: true, content: { "application/json": { schema: Body } } } },
  responses: {
    200: { description: "거래 상태", content: { "application/json": { schema: Result } } },
    400: errorDoc("INVALID_BODY", "본문이 잘못됐거나 이 서비스의 런치패드가 아님"),
    403: errorDoc("NOT_TOKEN_OWNER", "토큰 소유자가 연 런치패드가 아님"),
    404: errorDoc("TOKEN_NOT_FOUND", "런치패드의 토큰을 찾을 수 없음"),
    409: errorDoc("LAUNCHPAD_EXISTS", "이미 런치패드가 있음"),
    429: errorDoc("RATE_LIMITED", "요청이 너무 많음"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
  },
});

export function transactionRoutes(app: OpenAPIHono, deps: WriteDeps) {
  app.openapi(syncRoute, async (c) => {
    if (!(await deps.allowWrite(c))) throw new ApiError("RATE_LIMITED");
    const { hash, description } = c.req.valid("json");
    return c.json(await syncTransaction(deps, hash, description), 200);
  });
}
