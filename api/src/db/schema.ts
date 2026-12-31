import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  varchar,
  type AnyPgColumn,
  type PgDatabase,
  type PgQueryResultHKT,
} from "drizzle-orm/pg-core";

export const tokenKind = pgEnum("token_kind", ["meme", "basic", "pro"]);
export const demoPhase = pgEnum("demo_phase", ["subscription", "ticket", "ended"]);
export const linkType = pgEnum("link_type", [
  "website",
  "whitepaper",
  "github",
  "x",
  "telegram",
  "discord",
]);

export const address = (name: string) => char(name, { length: 42 });
/** 최소 단위의 정수. 이더리움의 가장 큰 정수(uint256)까지 담는다. */
export const amount = (name: string) => numeric(name, { precision: 78, scale: 0, mode: "bigint" });
export const time = (name: string) => timestamp(name, { withTimezone: true });
export const isAddress = (column: AnyPgColumn) => sql`${column} ~ '^0x[0-9a-f]{40}$'`;

/** 공용 샘플과 체험 공간이 함께 쓰는 열과 제약 */
export const tokenColumns = () => ({
  name: varchar("name", { length: 100 }).notNull(),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  imageUrl: text("image_url"),
  decimals: smallint("decimals").notNull().default(18),
  totalSupply: amount("total_supply").notNull(),
  kind: tokenKind("kind").notNull(),
  ownerAddress: address("owner_address").notNull(),
  isMintable: boolean("is_mintable").notNull().default(false),
  isBurnable: boolean("is_burnable").notNull().default(false),
  isFreezable: boolean("is_freezable").notNull().default(false),
  isBlacklistable: boolean("is_blacklistable").notNull().default(false),
  isRecoverable: boolean("is_recoverable").notNull().default(false),
  isOwnerChangeable: boolean("is_owner_changeable").notNull().default(false),
  createdAt: time("created_at").notNull().defaultNow(),
});

type Columns<Names extends string> = Record<Names, AnyPgColumn>;

export const tokenChecks = (
  t: Columns<"address" | "ownerAddress" | "decimals" | "totalSupply">,
) => [
  check("tokens_address_format", isAddress(t.address)),
  check("tokens_owner_address_format", isAddress(t.ownerAddress)),
  check("tokens_decimals_range", sql`${t.decimals} BETWEEN 0 AND 18`),
  check("tokens_total_supply_positive", sql`${t.totalSupply} > 0`),
];

export const launchpadColumns = () => ({
  description: text("description").notNull(),
  imageUrl: text("image_url"),
  tokenPool: amount("token_pool").notNull(),
  targetAmountWei: amount("target_amount_wei").notNull(),
  winningTickets: integer("winning_tickets").notNull(),
  subscriberCount: integer("subscriber_count").notNull().default(0),
  subscriptionStartAt: time("subscription_start_at").notNull(),
  subscriptionEndAt: time("subscription_end_at").notNull(),
  ticketStartAt: time("ticket_start_at").notNull(),
  ticketEndAt: time("ticket_end_at").notNull(),
  lotteryStartAt: time("lottery_start_at").notNull(),
  lotteryEndAt: time("lottery_end_at").notNull(),
  redemptionAt: time("redemption_at").notNull(),
  demoPhase: demoPhase("demo_phase"),
  createdAt: time("created_at").notNull().defaultNow(),
});

export const launchpadChecks = (
  t: Columns<Exclude<keyof ReturnType<typeof launchpadColumns>, "description" | "imageUrl">>,
) => [
  check("launchpads_token_pool_positive", sql`${t.tokenPool} > 0`),
  check("launchpads_target_amount_positive", sql`${t.targetAmountWei} > 0`),
  check("launchpads_winning_tickets_positive", sql`${t.winningTickets} > 0`),
  check("launchpads_subscriber_count_range", sql`${t.subscriberCount} >= 0`),
  // 당첨 티켓이 0이면 나눗셈 오류가 먼저 나지 않도록 NULLIF를 쓴다.
  check(
    "launchpads_ticket_price_whole",
    sql`${t.targetAmountWei} % NULLIF(${t.winningTickets}, 0) = 0`,
  ),
  check(
    "launchpads_schedule_order",
    sql`${t.subscriptionStartAt} < ${t.subscriptionEndAt}
        AND ${t.subscriptionEndAt} <= ${t.ticketStartAt}
        AND ${t.ticketStartAt} < ${t.ticketEndAt}
        AND ${t.ticketEndAt} <= ${t.lotteryStartAt}
        AND ${t.lotteryStartAt} < ${t.lotteryEndAt}
        AND ${t.lotteryEndAt} <= ${t.redemptionAt}`,
  ),
];

export const tokens = pgTable(
  "tokens",
  { address: address("address").primaryKey(), ...tokenColumns() },
  tokenChecks,
);

const tokenAddress = () =>
  address("token_address")
    .notNull()
    .references(() => tokens.address, { onDelete: "cascade" });

export const launchpads = pgTable(
  "launchpads",
  { tokenAddress: tokenAddress().primaryKey(), ...launchpadColumns() },
  launchpadChecks,
);

export const tokenHolders = pgTable(
  "token_holders",
  {
    tokenAddress: tokenAddress(),
    holderAddress: address("holder_address").notNull(),
    balance: amount("balance").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tokenAddress, t.holderAddress] }),
    check("token_holders_address_format", isAddress(t.holderAddress)),
    check("token_holders_balance_positive", sql`${t.balance} > 0`),
  ],
);

export const socialLinks = pgTable(
  "social_links",
  {
    tokenAddress: tokenAddress(),
    type: linkType("type").notNull(),
    url: text("url").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tokenAddress, t.type] }),
    check("social_links_url_https", sql`${t.url} LIKE 'https://%'`),
  ],
);

/** 운영의 Neon과 로컬의 PGlite를 모두 받는다. */
export type Db = PgDatabase<PgQueryResultHKT>;
