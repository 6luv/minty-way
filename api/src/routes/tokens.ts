import { createRoute, type OpenAPIHono, type z } from "@hono/zod-openapi";
import { findHolders, findSocialLinks, findToken, findTokens, type Source } from "../db/queries";
import type { Db, tokens } from "../db/schema";
import { ApiError, errorDoc } from "../errors";
import { addressParam, searchQuery, TokenDetail, TokenList, TokenSummary } from "../schemas";

const listRoute = createRoute({
  method: "get",
  path: "/api/tokens",
  operationId: "listTokens",
  tags: ["토큰"],
  summary: "토큰 목록 조회",
  description: "이름순으로 반환합니다. 검색 결과가 없으면 빈 목록을 반환합니다.",
  request: { query: searchQuery("이름, 심볼, 주소의 일부.", "mint") },
  responses: {
    200: {
      description: "토큰 목록",
      content: { "application/json": { schema: TokenList } },
    },
    400: errorDoc("INVALID_QUERY", "검색어가 잘못됨"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
  },
});

const detailRoute = createRoute({
  method: "get",
  path: "/api/tokens/{address}",
  operationId: "getToken",
  tags: ["토큰"],
  summary: "토큰 상세 조회",
  description: "토큰 정보와 보유자, 소셜 링크를 반환합니다. 보유자는 보유량이 많은 순서입니다.",
  request: {
    params: addressParam("토큰 주소.", "0xde30000000000000000000000000000000000001"),
  },
  responses: {
    200: {
      description: "토큰 상세",
      content: { "application/json": { schema: TokenDetail } },
    },
    400: errorDoc("INVALID_ADDRESS", "주소 형식이 잘못됨"),
    404: errorDoc("TOKEN_NOT_FOUND", "토큰을 찾을 수 없음"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
  },
});

export function toTokenSummary(token: typeof tokens.$inferSelect): z.infer<typeof TokenSummary> {
  return {
    address: token.address,
    name: token.name,
    symbol: token.symbol,
    imageUrl: token.imageUrl,
    decimals: token.decimals,
    totalSupply: token.totalSupply.toString(),
    kind: token.kind,
    ownerAddress: token.ownerAddress,
    permissions: {
      mintable: token.isMintable,
      burnable: token.isBurnable,
      freezable: token.isFreezable,
      blacklistable: token.isBlacklistable,
      recoverable: token.isRecoverable,
      ownerChangeable: token.isOwnerChangeable,
    },
  };
}

/** 소수점 둘째 자리까지 버림한 비율(%) */
const percentageOf = (part: bigint, total: bigint) => Number((part * 10_000n) / total) / 100;

export async function loadTokenDetail(db: Db, address: string, source?: Source) {
  const [row, holders, links] = await Promise.all([
    findToken(db, address, source),
    findHolders(db, address, source),
    findSocialLinks(db, address, source),
  ]);
  if (!row) throw new ApiError("TOKEN_NOT_FOUND");

  return {
    ...toTokenSummary(row.token),
    holders: holders.map((holder) => ({
      address: holder.address,
      balance: holder.balance.toString(),
      percentage: percentageOf(holder.balance, row.token.totalSupply),
    })),
    socialLinks: links,
    hasLaunchpad: row.launchpadAddress !== null,
  } satisfies z.infer<typeof TokenDetail>;
}

export function tokenRoutes(app: OpenAPIHono, db: Db) {
  app.openapi(listRoute, async (c) => {
    const rows = await findTokens(db, c.req.valid("query").q);
    return c.json({ items: rows.map(toTokenSummary) }, 200);
  });

  app.openapi(detailRoute, async (c) =>
    c.json(await loadTokenDetail(db, c.req.valid("param").address), 200),
  );
}
