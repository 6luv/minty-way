import { createRoute, z, type OpenAPIHono } from "@hono/zod-openapi";
import { LIMITS } from "../db/demo-schema";
import { findHolders, findLaunchpad, findToken } from "../db/queries";
import { workspaceSource, type Visitor } from "../db/workspace";
import { buyTickets, createLaunchpad, subscribe, SUBSCRIPTION_POINTS } from "../db/workspace-launchpads";
import { resolveSchedule, type Schedule } from "../demo-schedule";
import { ApiError, errorDoc } from "../errors";
import { ScheduleSchema } from "../schemas";
import {
  commonErrors,
  json,
  loadParticipation,
  loadWorkspaceLaunchpad,
  Participation,
  requireActionable,
  SAMPLE_WALLET,
  TAG,
  tokenParam,
  visitorOf,
  WorkspaceLaunchpadDetail,
  type WorkspaceDeps,
} from "./workspace";

const HOUR = 3_600_000;

const positiveAmount = (description: string, example: string) =>
  z
    .string()
    .regex(/^[1-9][0-9]{0,77}$/)
    .openapi({ description, example });

const toSchedule = (schedule: z.infer<typeof ScheduleSchema>): Schedule => ({
  subscriptionStartAt: new Date(schedule.subscriptionStartAt),
  subscriptionEndAt: new Date(schedule.subscriptionEndAt),
  ticketStartAt: new Date(schedule.ticketStartAt),
  ticketEndAt: new Date(schedule.ticketEndAt),
  lotteryStartAt: new Date(schedule.lotteryStartAt),
  lotteryEndAt: new Date(schedule.lotteryEndAt),
  redemptionAt: new Date(schedule.redemptionAt),
});

function isOrdered(schedule: z.infer<typeof ScheduleSchema>) {
  const s = toSchedule(schedule);
  return (
    s.subscriptionStartAt < s.subscriptionEndAt &&
    s.subscriptionEndAt <= s.ticketStartAt &&
    s.ticketStartAt < s.ticketEndAt &&
    s.ticketEndAt <= s.lotteryStartAt &&
    s.lotteryStartAt < s.lotteryEndAt &&
    s.lotteryEndAt <= s.redemptionAt
  );
}

const isDivisible = (amount: string, by: number) => BigInt(amount) % BigInt(by) === 0n;

/** 앞의 확인을 모두 통과했을 때만 검사한다. 숫자가 아닌 값을 BigInt로 바꾸다 실패하지 않게 한다. */
const rule = (message: string) => ({
  message,
  when: ({ issues }: { issues: unknown[] }) => issues.length === 0,
});

const CreateLaunchpad = z
  .strictObject({
    tokenAddress: z
      .string()
      .regex(/^0x[0-9a-fA-F]{40}$/)
      .transform((value) => value.toLowerCase())
      .openapi({
        type: "string",
        pattern: "^0x[0-9a-fA-F]{40}$",
        description: "내가 소유하고 런치패드가 없는 토큰. 대소문자를 구분하지 않습니다.",
        example: "0xde30000000000000000000000000000000000005",
      }),
    description: z
      .string()
      .trim()
      .min(1)
      .max(1000)
      // DB에 넣을 수 없는 널 문자를 거절한다.
      .regex(/^[^\u0000]*$/)
      .openapi({ example: "레몬차를 나누는 가상의 프로젝트입니다." }),
    tokenPool: positiveAmount(
      "판매 수량. 당첨 티켓 수로 나누어떨어지고 잔액 이하여야 합니다.",
      "100000000000000000000000",
    ),
    targetAmountWei: positiveAmount(
      "목표 금액. 당첨 티켓 수로 나누어떨어져야 합니다.",
      "10000000000000000000",
    ),
    winningTickets: z.int().min(1).max(2_147_483_647).openapi({ description: "당첨 티켓 수", example: 100 }),
    schedule: z.strictObject(ScheduleSchema.shape).openapi({
      description:
        "구독 시작 < 구독 종료 ≤ 티켓 시작 < 티켓 종료 ≤ 추첨 시작 < 추첨 종료 ≤ 분배. 구독 시작은 지금보다 1시간 넘게 이를 수 없습니다.",
      // 문서에서 그대로 실행해도 "너무 이른 시작"이 되지 않게 먼 날짜를 쓴다.
      example: {
        subscriptionStartAt: "2030-01-01T03:00:00.000Z",
        subscriptionEndAt: "2030-01-05T03:00:00.000Z",
        ticketStartAt: "2030-01-06T03:00:00.000Z",
        ticketEndAt: "2030-01-10T03:00:00.000Z",
        lotteryStartAt: "2030-01-11T03:00:00.000Z",
        lotteryEndAt: "2030-01-11T04:00:00.000Z",
        redemptionAt: "2030-01-12T03:00:00.000Z",
      },
    }),
  })
  .refine((body) => isOrdered(body.schedule), rule("일정의 순서를 확인해 주세요."))
  .refine(
    (body) => isDivisible(body.tokenPool, body.winningTickets),
    rule("판매 수량은 당첨 티켓 수로 나누어떨어져야 합니다."),
  )
  .refine(
    (body) => isDivisible(body.targetAmountWei, body.winningTickets),
    rule("목표 금액은 당첨 티켓 수로 나누어떨어져야 합니다."),
  )
  .openapi("CreateLaunchpad");

const BuyTickets = z
  .strictObject({
    quantity: z.int().min(1).max(LIMITS.tickets).openapi({ description: "이번에 살 장수", example: 3 }),
  })
  .openapi("BuyTickets");

const SubscriptionResult = z
  .object({
    points: z.int().min(0).openapi({ description: "남은 포인트", example: 9000 }),
    subscriberCount: z.int().min(0).openapi({ example: 129 }),
    participation: Participation.openapi({
      example: { subscribed: true, ticketCount: 0, ticketLimit: LIMITS.tickets },
    }),
  })
  .openapi("SubscriptionResult");

const TicketResult = z.object({ participation: Participation }).openapi("TicketResult");

const createLaunchpadRoute = createRoute({
  method: "post",
  path: "/api/workspace/launchpads",
  operationId: "createWorkspaceLaunchpad",
  tags: [TAG],
  summary: "런치패드 만들기",
  description: "판매 수량을 샘플 지갑의 잔액에서 빼고 런치패드를 만듭니다.",
  request: { body: { required: true, content: { "application/json": { schema: CreateLaunchpad } } } },
  responses: {
    201: json("만든 런치패드", WorkspaceLaunchpadDetail),
    400: errorDoc("INVALID_BODY", "본문이 잘못됨"),
    403: errorDoc("NOT_TOKEN_OWNER", "토큰 소유자가 아님"),
    404: errorDoc("TOKEN_NOT_FOUND", "토큰을 찾을 수 없음"),
    409: errorDoc(
      "LAUNCHPAD_EXISTS",
      "이미 런치패드가 있음(LAUNCHPAD_EXISTS) 또는 잔액이 부족함(INSUFFICIENT_BALANCE)",
    ),
    429: errorDoc("ACTION_LIMIT", "실행 한도를 모두 사용함"),
    ...commonErrors,
  },
});

const subscribeRoute = createRoute({
  method: "post",
  path: "/api/workspace/launchpads/{address}/subscription",
  operationId: "subscribeWorkspaceLaunchpad",
  tags: [TAG],
  summary: "런치패드 구독",
  description: "구독 기간에 1,000포인트를 쓰고 구독합니다. 본문은 없습니다.",
  request: { params: tokenParam },
  responses: {
    200: json("구독한 결과", SubscriptionResult),
    400: errorDoc("INVALID_ADDRESS", "주소 형식이 잘못됨"),
    404: errorDoc("LAUNCHPAD_NOT_FOUND", "런치패드를 찾을 수 없음"),
    409: errorDoc(
      "ALREADY_SUBSCRIBED",
      "이미 구독함(ALREADY_SUBSCRIBED), 구독 기간이 아님(PHASE_CLOSED) 또는 포인트가 부족함(INSUFFICIENT_POINTS)",
    ),
    429: errorDoc("ACTION_LIMIT", "실행 한도를 모두 사용함"),
    ...commonErrors,
  },
});

const buyTicketsRoute = createRoute({
  method: "post",
  path: "/api/workspace/launchpads/{address}/tickets",
  operationId: "buyWorkspaceTickets",
  tags: [TAG],
  summary: "티켓 구매",
  description: "티켓 구매 기간에 구독한 런치패드의 티켓을 삽니다. 런치패드마다 모두 30장까지 살 수 있습니다.",
  request: {
    params: tokenParam,
    body: { required: true, content: { "application/json": { schema: BuyTickets } } },
  },
  responses: {
    200: json("구매한 뒤의 참여 상태", TicketResult),
    400: errorDoc("INVALID_BODY", "주소 형식이 잘못됨(INVALID_ADDRESS) 또는 본문이 잘못됨(INVALID_BODY)"),
    404: errorDoc("LAUNCHPAD_NOT_FOUND", "런치패드를 찾을 수 없음"),
    409: errorDoc(
      "PHASE_CLOSED",
      "티켓 구매 기간이 아님(PHASE_CLOSED), 구독하지 않음(NOT_SUBSCRIBED) 또는 30장을 넘음(TICKET_LIMIT)",
    ),
    429: errorDoc("ACTION_LIMIT", "실행 한도를 모두 사용함"),
    ...commonErrors,
  },
});

export function workspaceLaunchpadRoutes(app: OpenAPIHono, { db, atomic, now }: WorkspaceDeps) {
  /**
   * 지금 진행 중인 기간. 런치패드가 없으면 undefined.
   * 만든 뒤에는 일정이 바뀌지 않아서, 쓰기 전에 따로 읽어도 된다.
   */
  async function loadOpenPhases(visitor: Visitor, address: string) {
    const row = await findLaunchpad(db, address, workspaceSource(visitor));
    if (!row) return undefined;
    const s = resolveSchedule(row.launchpad, row.launchpad.demoPhase, visitor.now);
    return {
      subscription: s.subscriptionStartAt <= visitor.now && visitor.now < s.subscriptionEndAt,
      ticket: s.ticketStartAt <= visitor.now && visitor.now < s.ticketEndAt,
    };
  }

  async function whyNotCreated(visitor: Visitor, tokenAddress: string, tokenPool: string) {
    await requireActionable(db, visitor);
    const source = workspaceSource(visitor);
    const row = await findToken(db, tokenAddress, source);
    if (!row) return new ApiError("TOKEN_NOT_FOUND");
    if (row.token.ownerAddress !== SAMPLE_WALLET) return new ApiError("NOT_TOKEN_OWNER");
    if (row.launchpadAddress) return new ApiError("LAUNCHPAD_EXISTS");
    const holders = await findHolders(db, tokenAddress, source);
    const balance = holders.find((holder) => holder.address === SAMPLE_WALLET)?.balance ?? 0n;
    if (balance < BigInt(tokenPool)) return new ApiError("INSUFFICIENT_BALANCE");
    return new Error("런치패드를 만들지 못한 이유를 찾지 못했습니다.");
  }

  async function whyNotSubscribed(visitor: Visitor, address: string) {
    const { points } = await requireActionable(db, visitor);
    const open = await loadOpenPhases(visitor, address);
    if (!open) return new ApiError("LAUNCHPAD_NOT_FOUND");
    const { subscribed } = await loadParticipation(db, visitor, address);
    if (subscribed) return new ApiError("ALREADY_SUBSCRIBED");
    if (!open.subscription) return new ApiError("PHASE_CLOSED");
    if (points < SUBSCRIPTION_POINTS) return new ApiError("INSUFFICIENT_POINTS");
    return new Error("구독하지 못한 이유를 찾지 못했습니다.");
  }

  async function whyNotBought(visitor: Visitor, address: string, quantity: number) {
    await requireActionable(db, visitor);
    const open = await loadOpenPhases(visitor, address);
    if (!open) return new ApiError("LAUNCHPAD_NOT_FOUND");
    if (!open.ticket) return new ApiError("PHASE_CLOSED");
    const { subscribed, ticketCount } = await loadParticipation(db, visitor, address);
    if (!subscribed) return new ApiError("NOT_SUBSCRIBED");
    if (ticketCount + quantity > LIMITS.tickets) return new ApiError("TICKET_LIMIT");
    return new Error("티켓을 사지 못한 이유를 찾지 못했습니다.");
  }

  app.openapi(createLaunchpadRoute, async (c) => {
    const body = c.req.valid("json");
    const visitor = await visitorOf(c, now());
    const schedule = toSchedule(body.schedule);
    if (schedule.subscriptionStartAt.getTime() < visitor.now.getTime() - HOUR) {
      throw new ApiError("INVALID_BODY", "구독 시작 시간이 너무 이릅니다.");
    }

    const created = await createLaunchpad(atomic, visitor, { ...body, ownerAddress: SAMPLE_WALLET, schedule });
    if (!created) throw await whyNotCreated(visitor, body.tokenAddress, body.tokenPool);
    return c.json(await loadWorkspaceLaunchpad(db, visitor, body.tokenAddress), 201);
  });

  app.openapi(subscribeRoute, async (c) => {
    const { address } = c.req.valid("param");
    const visitor = await visitorOf(c, now());
    const open = await loadOpenPhases(visitor, address);
    const result = open?.subscription ? await subscribe(atomic, visitor, address) : undefined;
    if (!result) throw await whyNotSubscribed(visitor, address);
    return c.json(
      { ...result, participation: { subscribed: true, ticketCount: 0, ticketLimit: LIMITS.tickets } },
      200,
    );
  });

  app.openapi(buyTicketsRoute, async (c) => {
    const { address } = c.req.valid("param");
    const { quantity } = c.req.valid("json");
    const visitor = await visitorOf(c, now());
    const open = await loadOpenPhases(visitor, address);
    const ticketCount = open?.ticket ? await buyTickets(atomic, visitor, address, quantity) : undefined;
    if (ticketCount === undefined) throw await whyNotBought(visitor, address, quantity);
    return c.json({ participation: { subscribed: true, ticketCount, ticketLimit: LIMITS.tickets } }, 200);
  });
}
