import { sql } from "drizzle-orm";
import type { Schedule } from "../demo-schedule";
import {
  demoLaunchpads,
  demoTokenHolders,
  demoTokens,
  LIMITS,
  participations,
  workspaces,
} from "./demo-schema";
import { isMine, lockWorkspace, type Atomic, type Visitor } from "./workspace";

export const SUBSCRIPTION_POINTS = 1000;

const at = (date: Date) => sql`${date.toISOString()}::timestamptz`;

/** 구독했으면 남은 포인트와 구독자 수, 조건이 맞지 않으면 undefined. 진행 기간은 먼저 확인해야 한다. */
export async function subscribe(atomic: Atomic, visitor: Visitor, address: string) {
  const [, rows] = await atomic([
    lockWorkspace(visitor),
    sql`WITH mine AS (
        SELECT ${workspaces.id} AS id FROM ${workspaces}
        WHERE ${isMine(visitor)} AND ${workspaces.points} >= ${SUBSCRIPTION_POINTS}
          AND ${workspaces.actionCount} < ${LIMITS.actions}
      ),
      joined AS (
        INSERT INTO ${participations} (workspace_id, token_address, subscribed_at)
        SELECT mine.id, ${demoLaunchpads.tokenAddress}, ${at(visitor.now)} FROM mine, ${demoLaunchpads}
        WHERE ${demoLaunchpads.workspaceId} = mine.id AND ${demoLaunchpads.tokenAddress} = ${address}
        ON CONFLICT DO NOTHING
        RETURNING workspace_id
      ),
      counted AS (
        UPDATE ${demoLaunchpads} SET subscriber_count = subscriber_count + 1 FROM joined
        WHERE ${demoLaunchpads.workspaceId} = joined.workspace_id
          AND ${demoLaunchpads.tokenAddress} = ${address}
        RETURNING joined.workspace_id AS id, subscriber_count
      )
      UPDATE ${workspaces}
      SET points = points - ${SUBSCRIPTION_POINTS}, action_count = action_count + 1
      FROM counted WHERE ${workspaces.id} = counted.id
      RETURNING points, counted.subscriber_count AS "subscriberCount"`,
  ]);
  return rows![0] as { points: number; subscriberCount: number } | undefined;
}

/** 샀으면 모두 몇 장인지, 조건이 맞지 않으면 undefined. 진행 기간은 먼저 확인해야 한다. */
export async function buyTickets(atomic: Atomic, visitor: Visitor, address: string, quantity: number) {
  const [, rows] = await atomic([
    lockWorkspace(visitor),
    sql`WITH bought AS (
        UPDATE ${participations} SET ticket_count = ticket_count + ${quantity}::int FROM ${workspaces}
        WHERE ${isMine(visitor)} AND ${workspaces.actionCount} < ${LIMITS.actions}
          AND ${participations.workspaceId} = ${workspaces.id}
          AND ${participations.tokenAddress} = ${address}
          AND ${participations.ticketCount} + ${quantity}::int <= ${LIMITS.tickets}
        RETURNING ${workspaces.id} AS id, ticket_count
      )
      UPDATE ${workspaces} SET action_count = action_count + 1
      FROM bought WHERE ${workspaces.id} = bought.id
      RETURNING bought.ticket_count AS "ticketCount"`,
  ]);
  return (rows![0] as { ticketCount: number } | undefined)?.ticketCount;
}

export interface NewLaunchpad {
  tokenAddress: string;
  ownerAddress: string;
  description: string;
  tokenPool: string;
  targetAmountWei: string;
  winningTickets: number;
  schedule: Schedule;
}

/** 판매 수량을 소유자의 잔액에서 빼고 런치패드를 만든다. 만들었으면 true, 조건이 맞지 않으면 false */
export async function createLaunchpad(atomic: Atomic, visitor: Visitor, launchpad: NewLaunchpad) {
  const { tokenAddress, ownerAddress, schedule } = launchpad;
  const [, rows] = await atomic([
    lockWorkspace(visitor),
    sql`WITH mine AS (
        SELECT ${workspaces.id} AS id FROM ${workspaces}
        WHERE ${isMine(visitor)} AND ${workspaces.actionCount} < ${LIMITS.actions}
      ),
      paid AS (
        UPDATE ${demoTokenHolders} SET balance = balance - ${launchpad.tokenPool}::numeric
        FROM mine, ${demoTokens}
        WHERE ${demoTokens.workspaceId} = mine.id AND ${demoTokens.address} = ${tokenAddress}
          AND ${demoTokens.ownerAddress} = ${ownerAddress}
          AND ${demoTokenHolders.workspaceId} = mine.id
          AND ${demoTokenHolders.tokenAddress} = ${tokenAddress}
          AND ${demoTokenHolders.holderAddress} = ${ownerAddress}
          AND ${demoTokenHolders.balance} >= ${launchpad.tokenPool}::numeric
          AND NOT EXISTS (
            SELECT 1 FROM ${demoLaunchpads}
            WHERE ${demoLaunchpads.workspaceId} = mine.id AND ${demoLaunchpads.tokenAddress} = ${tokenAddress}
          )
        RETURNING mine.id
      ),
      created AS (
        INSERT INTO ${demoLaunchpads} (
          workspace_id, token_address, description, token_pool, target_amount_wei, winning_tickets,
          subscription_start_at, subscription_end_at, ticket_start_at, ticket_end_at,
          lottery_start_at, lottery_end_at, redemption_at
        )
        SELECT paid.id, ${tokenAddress}::char(42), ${launchpad.description}::text,
          ${launchpad.tokenPool}::numeric, ${launchpad.targetAmountWei}::numeric, ${launchpad.winningTickets}::int,
          ${at(schedule.subscriptionStartAt)}, ${at(schedule.subscriptionEndAt)},
          ${at(schedule.ticketStartAt)}, ${at(schedule.ticketEndAt)},
          ${at(schedule.lotteryStartAt)}, ${at(schedule.lotteryEndAt)}, ${at(schedule.redemptionAt)}
        FROM paid
        RETURNING workspace_id
      )
      UPDATE ${workspaces} SET action_count = action_count + 1
      FROM created WHERE ${workspaces.id} = created.workspace_id
      RETURNING id`,
  ]);
  return rows!.length > 0;
}
