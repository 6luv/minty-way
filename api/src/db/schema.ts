import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  char,
  check,
  integer,
  numeric,
  pgEnum,
  pgSchema,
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
export const linkType = pgEnum("link_type", [
  "website",
  "whitepaper",
  "github",
  "x",
  "telegram",
  "discord",
]);

const address = (name: string) => char(name, { length: 42 });
/** 최소 단위의 정수. 이더리움의 가장 큰 정수(uint256)까지 담는다. */
const amount = (name: string) => numeric(name, { precision: 78, scale: 0, mode: "bigint" });
const time = (name: string) => timestamp(name, { withTimezone: true });
const flag = (name: string) => boolean(name).notNull().default(false);
const isAddress = (column: AnyPgColumn) => sql`${column} ~ '^0x[0-9a-f]{40}$'`;
/** 이 블록까지의 상태다. 늦게 도착한 옛 상태가 덮어쓰지 못하게 한다. */
const syncedBlock = () => bigint("synced_block", { mode: "number" }).notNull();

/** Sepolia의 상태를 옮겨 적은 데이터. 원본은 체인이고, 끝난 거래를 확인할 때마다 다시 읽는다. */
export const chain = pgSchema("chain");

export const tokens = chain.table(
  "tokens",
  {
    address: address("address").primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    symbol: varchar("symbol", { length: 20 }).notNull(),
    imageUrl: text("image_url"),
    decimals: smallint("decimals").notNull().default(18),
    totalSupply: amount("total_supply").notNull(),
    kind: tokenKind("kind").notNull(),
    ownerAddress: address("owner_address").notNull(),
    isMintable: flag("is_mintable"),
    isBurnable: flag("is_burnable"),
    isFreezable: flag("is_freezable"),
    isBlacklistable: flag("is_blacklistable"),
    isRecoverable: flag("is_recoverable"),
    isOwnerChangeable: flag("is_owner_changeable"),
    createdAt: time("created_at").notNull().defaultNow(),
    syncedBlock: syncedBlock(),
    /** 부적절한 이름의 토큰을 목록에서 내릴 때 쓴다. */
    isHidden: flag("is_hidden"),
  },
  (t) => [check("tokens_address_format", isAddress(t.address))],
);

const tokenAddress = () =>
  address("token_address")
    .notNull()
    .references(() => tokens.address, { onDelete: "cascade" });

export const launchpads = chain.table("launchpads", {
  tokenAddress: tokenAddress().primaryKey(),
  address: address("address").notNull().unique(),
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
  createdAt: time("created_at").notNull().defaultNow(),
  syncedBlock: syncedBlock(),
});

/** 이 서비스의 거래에서 본 보유자. 다른 곳에서 한 전송은 다음에 확인할 때 반영된다. */
export const tokenHolders = chain.table(
  "token_holders",
  {
    tokenAddress: tokenAddress(),
    holderAddress: address("holder_address").notNull(),
    balance: amount("balance").notNull(),
    syncedBlock: syncedBlock(),
  },
  (t) => [primaryKey({ columns: [t.tokenAddress, t.holderAddress] })],
);

export const socialLinks = chain.table(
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
