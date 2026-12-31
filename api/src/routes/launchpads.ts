import { createRoute, type OpenAPIHono, type z } from "@hono/zod-openapi";
import type { AppOptions } from "../app";
import { findLaunchpad, findLaunchpads, findSocialLinks } from "../db/queries";
import type { Db } from "../db/schema";
import { resolveSchedule } from "../demo-schedule";
import { errorBody, errorDoc } from "../errors";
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

function toSummary({ launchpad, token }: Row, now: Date): z.infer<typeof LaunchpadSummary> {
  const s = resolveSchedule(launchpad, launchpad.demoPhase, now);
  return {
    tokenAddress: token.address,
    name: token.name,
    symbol: token.symbol,
    imageUrl: launchpad.imageUrl,
    schedule: {
      subscriptionStartAt: s.subscriptionStartAt.toISOString(),
      subscriptionEndAt: s.subscriptionEndAt.toISOString(),
      ticketStartAt: s.ticketStartAt.toISOString(),
      ticketEndAt: s.ticketEndAt.toISOString(),
      lotteryStartAt: s.lotteryStartAt.toISOString(),
      lotteryEndAt: s.lotteryEndAt.toISOString(),
      redemptionAt: s.redemptionAt.toISOString(),
    },
  };
}

export function launchpadRoutes(
  app: OpenAPIHono,
  db: Db,
  { now = () => new Date() }: AppOptions,
) {
  app.openapi(listRoute, async (c) => {
    const rows = await findLaunchpads(db, c.req.valid("query").q);
    const current = now();
    return c.json({ items: rows.map((row) => toSummary(row, current)) }, 200);
  });

  app.openapi(detailRoute, async (c) => {
    const { address } = c.req.valid("param");
    const [row, links] = await Promise.all([findLaunchpad(db, address), findSocialLinks(db, address)]);
    if (!row) return c.json(errorBody("LAUNCHPAD_NOT_FOUND"), 404);

    const { launchpad, token } = row;
    const { targetAmountWei, tokenPool, winningTickets } = launchpad;
    return c.json(
      {
        ...toSummary(row, now()),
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
      },
      200,
    );
  });
}
