import { z } from "@hono/zod-openapi";

export const Address = z
  .string()
  .regex(/^0x[0-9a-f]{40}$/)
  .openapi("Address", { example: "0xde30000000000000000000000000000000000001" });

export const IntegerString = z
  .string()
  .regex(/^(0|[1-9][0-9]*)$/)
  .openapi("IntegerString", {
    description: "최소 단위의 정수 문자열",
    example: "1000000000000000000000000",
  });

export const ImageUrl = z.string().nullable().openapi("ImageUrl", {
  description: "이미지 주소. 없으면 null",
  example: "/samples/mint-leaf.svg",
});

/** 경로의 주소. 대소문자를 구분하지 않도록 소문자로 바꾼다. */
export const addressParam = (description: string, example: string) =>
  z.object({
    address: z
      .string()
      .regex(/^0x[0-9a-fA-F]{40}$/)
      .transform((value) => value.toLowerCase())
      .openapi({
        param: { name: "address", in: "path" },
        type: "string",
        pattern: "^0x[0-9a-fA-F]{40}$",
        description: `${description} 대소문자를 구분하지 않습니다.`,
        example,
      }),
  });

export const searchQuery = (description: string, example: string) =>
  z.object({
    q: z
      .string()
      .max(100)
      .optional()
      .openapi({
        param: { name: "q", in: "query" },
        description: `${description} 대소문자를 구분하지 않습니다.`,
        example,
      }),
  });

export const SocialLink = z
  .object({
    type: z
      .enum(["website", "whitepaper", "github", "x", "telegram", "discord"])
      .openapi({ example: "website" }),
    url: z.url().openapi({ example: "https://example.com" }),
  })
  .openapi("SocialLink");

const dateTime = (example: string) => z.iso.datetime().openapi({ example });

export const ScheduleSchema = z
  .object({
    subscriptionStartAt: dateTime("2026-12-30T03:00:00.000Z"),
    subscriptionEndAt: dateTime("2027-01-03T03:00:00.000Z"),
    ticketStartAt: dateTime("2027-01-04T03:00:00.000Z"),
    ticketEndAt: dateTime("2027-01-08T03:00:00.000Z"),
    lotteryStartAt: dateTime("2027-01-09T03:00:00.000Z"),
    lotteryEndAt: dateTime("2027-01-09T04:00:00.000Z"),
    redemptionAt: dateTime("2027-01-10T03:00:00.000Z"),
  })
  .openapi("Schedule");

export const LaunchpadSummary = z
  .object({
    tokenAddress: Address,
    name: z.string().openapi({ example: "Mint Leaf" }),
    symbol: z.string().openapi({ example: "MLEAF" }),
    imageUrl: ImageUrl,
    schedule: ScheduleSchema,
  })
  .openapi("LaunchpadSummary");

export const LaunchpadList = z
  .object({ items: z.array(LaunchpadSummary) })
  .openapi("LaunchpadList");

const amount = (description: string, example: string) =>
  IntegerString.openapi({ description, example });

export const LaunchpadDetail = LaunchpadSummary.extend({
  launchpadAddress: Address.openapi({ description: "판매 컨트랙트 주소" }),
  description: z.string().openapi({ example: "작은 화분에서 시작한 민트 농장 이야기입니다." }),
  ownerAddress: Address,
  decimals: z.int().min(0).max(18).openapi({ example: 18 }),
  totalSupply: IntegerString,
  tokenPool: amount("판매 수량", "100000000000000000000000"),
  targetAmountWei: amount("목표 금액", "10000000000000000000"),
  winningTickets: z.int().min(1).openapi({ description: "당첨 티켓 수", example: 100 }),
  ticketPriceWei: amount("티켓 1장 가격", "100000000000000000"),
  tokenPriceWei: amount("토큰 1개 가격", "100000000000000"),
  subscriberCount: z.int().min(0).openapi({ example: 128 }),
  socialLinks: z.array(SocialLink),
}).openapi("LaunchpadDetail");

const TokenPermissions = z
  .object({
    mintable: z.boolean().openapi({ example: true }),
    burnable: z.boolean().openapi({ example: true }),
    freezable: z.boolean().openapi({ example: true }),
    blacklistable: z.boolean().openapi({ example: true }),
    recoverable: z.boolean().openapi({ example: true }),
    ownerChangeable: z.boolean().openapi({ example: true }),
  })
  .openapi("Permissions", { description: "토큰이 지원하는 관리 기능" });

export const TokenSummary = z
  .object({
    address: Address,
    name: z.string().openapi({ example: "Mint Leaf" }),
    symbol: z.string().openapi({ example: "MLEAF" }),
    imageUrl: ImageUrl,
    decimals: z.int().min(0).max(18).openapi({ example: 18 }),
    totalSupply: IntegerString,
    kind: z.enum(["meme", "basic", "pro"]).openapi({ example: "pro" }),
    ownerAddress: Address,
    permissions: TokenPermissions,
  })
  .openapi("TokenSummary");

export const TokenList = z.object({ items: z.array(TokenSummary) }).openapi("TokenList");

const TokenHolder = z
  .object({
    address: Address,
    balance: IntegerString,
    percentage: z.number().min(0).max(100).openapi({
      description: "총 발행량 대비 비율. 소수점 둘째 자리까지",
      example: 42.5,
    }),
  })
  .openapi("TokenHolder");

export const TokenDetail = TokenSummary.extend({
  holders: z.array(TokenHolder),
  socialLinks: z.array(SocialLink),
  hasLaunchpad: z.boolean().openapi({ example: true }),
}).openapi("TokenDetail");

export const WalletToken = TokenSummary.extend({ balance: IntegerString }).openapi("WalletToken");

export const WalletTokenList = z
  .object({ items: z.array(WalletToken) })
  .openapi("WalletTokenList");
