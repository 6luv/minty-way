import { sql } from "drizzle-orm";
import {
  bigint,
  char,
  check,
  foreignKey,
  integer,
  pgSchema,
  primaryKey,
  text,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import {
  address,
  amount,
  isAddress,
  launchpadChecks,
  launchpadColumns,
  linkType,
  time,
  tokenChecks,
  tokenColumns,
} from "./schema";

export const LIMITS = {
  liveWorkspaces: 500,
  actions: 200,
  createdTokens: 5,
  recipients: 500,
  recipientsPerTransfer: 100,
  tickets: 30,
} as const;
export const START_POINTS = 10_000;

/** 방문자마다 나뉜 체험 데이터. 공용 샘플(public)과 섞이지 않게 스키마를 나눈다. */
export const demo = pgSchema("demo");

const between = (column: AnyPgColumn, max: number) =>
  sql`${column} BETWEEN 0 AND ${sql.raw(String(max))}`;
const count = (name: string) => integer(name).notNull().default(0);

export const workspaces = demo.table(
  "workspaces",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    /** 쿠키 값의 SHA-256. 원래 값은 저장하지 않는다. */
    tokenHash: char("token_hash", { length: 64 }).notNull().unique(),
    points: integer("points").notNull().default(START_POINTS),
    actionCount: count("action_count"),
    tokenCount: count("token_count"),
    recipientCount: count("recipient_count"),
    createdAt: time("created_at").notNull(),
    expiresAt: time("expires_at").notNull(),
  },
  (t) => [
    check("workspaces_points_range", sql`${t.points} >= 0`),
    check("workspaces_action_count_range", between(t.actionCount, LIMITS.actions)),
    check("workspaces_token_count_range", between(t.tokenCount, LIMITS.createdTokens)),
    check("workspaces_recipient_count_range", between(t.recipientCount, LIMITS.recipients)),
  ],
);

const workspaceId = () => bigint("workspace_id", { mode: "number" }).notNull();
const tokenAddress = () => address("token_address").notNull();

export const demoTokens = demo.table(
  "tokens",
  {
    workspaceId: workspaceId().references(() => workspaces.id, { onDelete: "cascade" }),
    address: address("address").notNull(),
    ...tokenColumns(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.address] }), ...tokenChecks(t)],
);

/** 같은 체험 공간의 토큰만 가리킬 수 있다. */
const ownToken = (name: string, t: { workspaceId: AnyPgColumn; tokenAddress: AnyPgColumn }) =>
  foreignKey({
    name,
    columns: [t.workspaceId, t.tokenAddress],
    foreignColumns: [demoTokens.workspaceId, demoTokens.address],
  }).onDelete("cascade");

export const demoLaunchpads = demo.table(
  "launchpads",
  { workspaceId: workspaceId(), tokenAddress: tokenAddress(), ...launchpadColumns() },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.tokenAddress] }),
    ownToken("launchpads_token_fk", t),
    ...launchpadChecks(t),
    check(
      "launchpads_token_pool_whole",
      sql`${t.tokenPool} % NULLIF(${t.winningTickets}, 0) = 0`,
    ),
  ],
);

export const demoTokenHolders = demo.table(
  "token_holders",
  {
    workspaceId: workspaceId(),
    tokenAddress: tokenAddress(),
    holderAddress: address("holder_address").notNull(),
    balance: amount("balance").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.tokenAddress, t.holderAddress] }),
    ownToken("token_holders_token_fk", t),
    check("token_holders_address_format", isAddress(t.holderAddress)),
    // 모두 보내면 0이 된다. 조회할 때 뺀다.
    check("token_holders_balance_range", sql`${t.balance} >= 0`),
  ],
);

export const demoSocialLinks = demo.table(
  "social_links",
  {
    workspaceId: workspaceId(),
    tokenAddress: tokenAddress(),
    type: linkType("type").notNull(),
    url: text("url").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.tokenAddress, t.type] }),
    ownToken("social_links_token_fk", t),
    check("social_links_url_https", sql`${t.url} LIKE 'https://%'`),
  ],
);

/** 샘플 지갑의 런치패드 참여 기록. 행이 있으면 구독한 것이다. */
export const participations = demo.table(
  "participations",
  {
    workspaceId: workspaceId(),
    tokenAddress: tokenAddress(),
    ticketCount: count("ticket_count"),
    subscribedAt: time("subscribed_at").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.tokenAddress] }),
    foreignKey({
      name: "participations_launchpad_fk",
      columns: [t.workspaceId, t.tokenAddress],
      foreignColumns: [demoLaunchpads.workspaceId, demoLaunchpads.tokenAddress],
    }).onDelete("cascade"),
    check("participations_ticket_count_range", between(t.ticketCount, LIMITS.tickets)),
  ],
);
