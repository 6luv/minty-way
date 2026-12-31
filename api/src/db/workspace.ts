import { eq, getTableColumns, lte, sql, type SQL } from "drizzle-orm";
import {
  demoLaunchpads,
  demoSocialLinks,
  demoTokenHolders,
  demoTokens,
  LIMITS,
  participations,
  START_POINTS,
  workspaces,
} from "./demo-schema";
import type { Source } from "./queries";
import { launchpads, socialLinks, tokenHolders, tokens, type Db } from "./schema";

type Row = Record<string, unknown>;

/**
 * 문장들을 한 트랜잭션으로 실행하고 문장마다 결과 행을 돌려준다.
 * Neon HTTP는 미리 정한 문장 묶음만 트랜잭션으로 보낼 수 있어, 앞 문장의 결과로 다음 문장을 정하지 못한다.
 */
export type Atomic = (statements: SQL[]) => Promise<Row[][]>;

export const inTransaction =
  (db: Db): Atomic =>
  (statements) =>
    db.transaction(async (tx) => {
      const results: Row[][] = [];
      for (const statement of statements) {
        results.push(((await tx.execute(statement)) as unknown as { rows: Row[] }).rows);
      }
      return results;
    });

/** 지금 요청한 방문자. 공간은 항상 쿠키로만 찾는다. */
export interface Visitor {
  tokenHash: string;
  now: Date;
}

const at = (date: Date) => sql`${date.toISOString()}::timestamptz`;

/** 끝나지 않은 내 체험 공간의 조건. 뒤에 FROM demo.workspaces가 있어야 한다. */
export const isMine = ({ tokenHash, now }: Visitor) =>
  sql`${workspaces.tokenHash} = ${tokenHash} AND ${workspaces.expiresAt} > ${at(now)}`;

/** 쓰기 트랜잭션의 첫 문장. 같은 방문자의 요청을 차례로 처리하게 한다. */
export const lockWorkspace = (visitor: Visitor) =>
  sql`SELECT 1 FROM ${workspaces} WHERE ${isMine(visitor)} FOR UPDATE`;

export async function findWorkspace(db: Db, visitor: Visitor) {
  const [row] = await db.select().from(workspaces).where(isMine(visitor));
  return row;
}

/** 내 체험 공간의 행만 읽는다. */
export function workspaceSource(visitor: Visitor): Source {
  const id = sql`(SELECT ${workspaces.id} FROM ${workspaces} WHERE ${isMine(visitor)})`;
  const tables = {
    tokens: demoTokens,
    launchpads: demoLaunchpads,
    tokenHolders: demoTokenHolders,
    socialLinks: demoSocialLinks,
  };
  return {
    // 체험용 테이블은 공용 테이블의 열을 모두 가지고 있다.
    ...(tables as unknown as Omit<Source, "within">),
    within: (table) => sql`${(table as typeof demoTokens).workspaceId} = ${id}`,
  };
}

type Table = Parameters<typeof getTableColumns>[0];

/** 공용 테이블의 모든 열을 체험용 테이블로 복사하는 문장 */
function copy(from: Table, to: Table) {
  const names = sql.join(
    Object.values(getTableColumns(from)).map((column) => sql.identifier(column.name)),
    sql`, `,
  );
  const values = sql.join(
    Object.values(getTableColumns(from)).map((column) => sql`s.${sql.identifier(column.name)}`),
    sql`, `,
  );
  return sql`INSERT INTO ${to} (workspace_id, ${names}) SELECT mine.id, ${values} FROM mine, ${from} s`;
}

/** 토큰이 하나도 없는 체험 공간에 공용 샘플을 넣는다. */
const copySamples = (visitor: Visitor) => sql`
  WITH mine AS (
    SELECT ${workspaces.id} AS id FROM ${workspaces}
    WHERE ${isMine(visitor)}
      AND NOT EXISTS (SELECT 1 FROM ${demoTokens} WHERE ${demoTokens.workspaceId} = ${workspaces.id})
  ),
  copied_tokens AS (${copy(tokens, demoTokens)}),
  copied_holders AS (${copy(tokenHolders, demoTokenHolders)}),
  copied_links AS (${copy(socialLinks, demoSocialLinks)}),
  copied_launchpads AS (${copy(launchpads, demoLaunchpads)})
  INSERT INTO ${participations} (workspace_id, token_address, subscribed_at)
  SELECT mine.id, s.token_address, ${at(visitor.now)} FROM mine, ${launchpads} s
  WHERE s.demo_phase = 'ticket'`;

const DAY = 86_400_000;

/** 만들었으면 true, 한도에 걸렸으면 false */
export async function createWorkspace(atomic: Atomic, visitor: Visitor) {
  const [, created] = await atomic([
    // 동시에 만드는 요청이 한도를 함께 넘지 않게 차례로 처리한다.
    sql`SELECT pg_advisory_xact_lock(hashtext('demo.workspaces'))`,
    sql`INSERT INTO ${workspaces} (token_hash, created_at, expires_at)
      SELECT ${visitor.tokenHash}, ${at(visitor.now)}, ${at(new Date(visitor.now.getTime() + DAY))}
      WHERE (SELECT count(*) FROM ${workspaces} WHERE ${workspaces.expiresAt} > ${at(visitor.now)})
        < ${LIMITS.liveWorkspaces}
      RETURNING id`,
    copySamples(visitor),
  ]);
  return created!.length > 0;
}

/** 되돌렸으면 true, 실행 횟수를 모두 썼거나 공간이 없으면 false */
export async function resetWorkspace(atomic: Atomic, visitor: Visitor) {
  const [, , reset] = await atomic([
    lockWorkspace(visitor),
    sql`DELETE FROM ${demoTokens} USING ${workspaces}
      WHERE ${demoTokens.workspaceId} = ${workspaces.id} AND ${isMine(visitor)}
        AND ${workspaces.actionCount} < ${LIMITS.actions}`,
    sql`UPDATE ${workspaces}
      SET points = ${START_POINTS}, token_count = 0, action_count = action_count + 1
      WHERE ${isMine(visitor)} AND ${workspaces.actionCount} < ${LIMITS.actions}
      RETURNING id`,
    copySamples(visitor),
  ]);
  return reset!.length > 0;
}

export const deleteExpiredWorkspaces = (db: Db, now: Date) =>
  db.delete(workspaces).where(lte(workspaces.expiresAt, now));

export async function findParticipation(db: Db, visitor: Visitor, address: string) {
  const [row] = await db
    .select({ ticketCount: participations.ticketCount })
    .from(participations)
    .innerJoin(workspaces, eq(workspaces.id, participations.workspaceId))
    .where(sql`${isMine(visitor)} AND ${participations.tokenAddress} = ${address}`);
  return row;
}
