import { createRoute, type OpenAPIHono } from "@hono/zod-openapi";
import { findWalletTokens } from "../db/queries";
import type { Db } from "../db/schema";
import { errorDoc } from "../errors";
import { addressParam, WalletTokenList } from "../schemas";
import { toTokenSummary } from "./tokens";

const tokensRoute = createRoute({
  method: "get",
  path: "/api/wallets/{address}/tokens",
  operationId: "listWalletTokens",
  tags: ["지갑"],
  summary: "지갑의 보유 토큰 조회",
  description: "보유한 토큰과 수량을 이름순으로 반환합니다. 보유한 토큰이 없으면 빈 목록을 반환합니다.",
  request: {
    params: addressParam("지갑 주소.", "0xde300000000000000000000000000000000000ff"),
  },
  responses: {
    200: {
      description: "보유 토큰 목록",
      content: { "application/json": { schema: WalletTokenList } },
    },
    400: errorDoc("INVALID_ADDRESS", "주소 형식이 잘못됨"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
  },
});

export function walletRoutes(app: OpenAPIHono, db: Db) {
  app.openapi(tokensRoute, async (c) => {
    const rows = await findWalletTokens(db, c.req.valid("param").address);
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
