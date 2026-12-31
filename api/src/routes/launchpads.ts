import { createRoute, type OpenAPIHono, type z } from "@hono/zod-openapi";
import { findLaunchpad, findLaunchpads, findSocialLinks } from "../db/queries";
import type { Db } from "../db/schema";
import { ApiError, errorDoc } from "../errors";
import { addressParam, LaunchpadDetail, LaunchpadList, LaunchpadSummary, searchQuery } from "../schemas";

const listRoute = createRoute({
  method: "get",
  path: "/api/launchpads",
  operationId: "listLaunchpads",
  tags: ["런치패드"],
  summary: "런치패드 목록 조회",
  description: "이름순으로 반환합니다. 검색 결과가 없으면 빈 목록을 반환합니다.",
  request: { query: searchQuery("토큰 이름이나 심볼의 일부.", "mleaf") },
  responses: {
    200: {
      description: "런치패드 목록",
      content: { "application/json": { schema: LaunchpadList } },
    },
    400: errorDoc("INVALID_QUERY", "검색어가 잘못됨"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
  },
});

const detailRoute = createRoute({
  method: "get",
  path: "/api/launchpads/{address}",
  operationId: "getLaunchpad",
  tags: ["런치패드"],
  summary: "런치패드 상세 조회",
  description: "토큰 주소로 런치패드의 일정과 모집 정보, 소셜 링크를 반환합니다.",
  request: {
    params: addressParam("토큰 주소.", "0xde30000000000000000000000000000000000001"),
  },
  responses: {
    200: {
      description: "런치패드 상세",
      content: { "application/json": { schema: LaunchpadDetail } },
    },
    400: errorDoc("INVALID_ADDRESS", "주소 형식이 잘못됨"),
    404: errorDoc("LAUNCHPAD_NOT_FOUND", "런치패드를 찾을 수 없음"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
  },
});

type Row = NonNullable<Awaited<ReturnType<typeof findLaunchpad>>>;

function toLaunchpadSummary({ launchpad, token }: Row): z.infer<typeof LaunchpadSummary> {
  return {
    tokenAddress: token.address,
    name: token.name,
    symbol: token.symbol,
    imageUrl: launchpad.imageUrl,
    schedule: {
      subscriptionStartAt: launchpad.subscriptionStartAt.toISOString(),
      subscriptionEndAt: launchpad.subscriptionEndAt.toISOString(),
      ticketStartAt: launchpad.ticketStartAt.toISOString(),
      ticketEndAt: launchpad.ticketEndAt.toISOString(),
      lotteryStartAt: launchpad.lotteryStartAt.toISOString(),
      lotteryEndAt: launchpad.lotteryEndAt.toISOString(),
      redemptionAt: launchpad.redemptionAt.toISOString(),
    },
  };
}

async function loadLaunchpadDetail(db: Db, address: string) {
  const [row, links] = await Promise.all([
    findLaunchpad(db, address),
    findSocialLinks(db, address),
  ]);
  if (!row) throw new ApiError("LAUNCHPAD_NOT_FOUND");

  const { launchpad, token } = row;
  const { targetAmountWei, tokenPool, winningTickets } = launchpad;
  return {
    ...toLaunchpadSummary(row),
    launchpadAddress: launchpad.address,
    description: launchpad.description,
    ownerAddress: token.ownerAddress,
    decimals: token.decimals,
    totalSupply: token.totalSupply.toString(),
    tokenPool: tokenPool.toString(),
    targetAmountWei: targetAmountWei.toString(),
    winningTickets,
    ticketPriceWei: (targetAmountWei / BigInt(winningTickets)).toString(),
    tokenPriceWei: ((targetAmountWei * 10n ** BigInt(token.decimals)) / tokenPool).toString(),
    subscriberCount: launchpad.subscriberCount,
    socialLinks: links,
  } satisfies z.infer<typeof LaunchpadDetail>;
}

export function launchpadRoutes(app: OpenAPIHono, db: Db) {
  app.openapi(listRoute, async (c) => {
    const rows = await findLaunchpads(db, c.req.valid("query").q);
    return c.json({ items: rows.map(toLaunchpadSummary) }, 200);
  });

  app.openapi(detailRoute, async (c) =>
    c.json(await loadLaunchpadDetail(db, c.req.valid("param").address), 200),
  );
}
