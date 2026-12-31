import { sql } from "drizzle-orm";
import { demoSocialLinks, demoTokenHolders, demoTokens, LIMITS, workspaces } from "./demo-schema";
import { isMine, lockWorkspace, type Atomic, type Visitor } from "./workspace";

const permissionColumns = {
  mintable: demoTokens.isMintable,
  burnable: demoTokens.isBurnable,
  freezable: demoTokens.isFreezable,
  blacklistable: demoTokens.isBlacklistable,
  recoverable: demoTokens.isRecoverable,
  ownerChangeable: demoTokens.isOwnerChangeable,
};
export type Permission = keyof typeof permissionColumns;
export type Permissions = Record<Permission, boolean>;
export const PERMISSIONS = Object.keys(permissionColumns) as [Permission, ...Permission[]];

/** 실행 횟수가 남은 내 체험 공간의 조건 */
const canAct = (visitor: Visitor) =>
  sql`${isMine(visitor)} AND ${workspaces.actionCount} < ${LIMITS.actions}`;

export interface NewToken {
  address: string;
  name: string;
  symbol: string;
  totalSupply: string;
  kind: "meme" | "basic" | "pro";
  ownerAddress: string;
  permissions: Permissions;
}

/** 발행량 전부를 holder에게 준다. 만들었으면 true */
export async function insertToken(atomic: Atomic, visitor: Visitor, token: NewToken, holder: string) {
  const { permissions } = token;
  const [, created] = await atomic([
    lockWorkspace(visitor),
    sql`WITH ws AS (
        SELECT ${workspaces.id} AS id FROM ${workspaces}
        WHERE ${canAct(visitor)} AND ${workspaces.tokenCount} < ${LIMITS.createdTokens}
      ),
      token AS (
        INSERT INTO ${demoTokens} (workspace_id, address, name, symbol, total_supply, kind, owner_address,
          is_mintable, is_burnable, is_freezable, is_blacklistable, is_recoverable, is_owner_changeable, created_at)
        SELECT ws.id, ${token.address}, ${token.name}, ${token.symbol}, ${token.totalSupply}, ${token.kind},
          ${token.ownerAddress}, ${permissions.mintable}, ${permissions.burnable}, ${permissions.freezable},
          ${permissions.blacklistable}, ${permissions.recoverable}, ${permissions.ownerChangeable},
          ${visitor.now.toISOString()}
        FROM ws
        RETURNING workspace_id, address, total_supply
      ),
      holder AS (
        INSERT INTO ${demoTokenHolders} (workspace_id, token_address, holder_address, balance)
        SELECT token.workspace_id, token.address, ${holder}, token.total_supply FROM token
      )
      UPDATE ${workspaces} SET action_count = action_count + 1, token_count = token_count + 1
      FROM token WHERE ${workspaces.id} = token.workspace_id
      RETURNING ${workspaces.id}`,
  ]);
  return created!.length > 0;
}

export interface Transfer {
  tokenAddress: string;
  sender: string;
  /** 보내는 사람을 뺀, 서로 다른 주소 */
  amounts: Map<string, bigint>;
  total: bigint;
}

/** 보낸 뒤 남은 잔액. 보내지 못했으면 undefined */
export async function transferTokens(atomic: Atomic, visitor: Visitor, transfer: Transfer) {
  const { tokenAddress, sender, amounts, total } = transfer;
  const input = JSON.stringify(
    [...amounts].map(([address, amount]) => ({ address, amount: amount.toString() })),
  );
  const [, sent] = await atomic([
    lockWorkspace(visitor),
    sql`WITH ws AS (
        SELECT ${workspaces.id} AS id FROM ${workspaces}
        WHERE ${canAct(visitor)}
          AND ${workspaces.recipientCount} + ${amounts.size}::int <= ${LIMITS.recipients}
      ),
      debit AS (
        UPDATE ${demoTokenHolders} AS h SET balance = h.balance - ${total.toString()}::numeric
        FROM ws
        WHERE h.workspace_id = ws.id AND h.token_address = ${tokenAddress} AND h.holder_address = ${sender}
          AND h.balance >= ${total.toString()}::numeric
        RETURNING h.workspace_id, h.token_address, h.balance
      ),
      credit AS (
        INSERT INTO ${demoTokenHolders} AS h (workspace_id, token_address, holder_address, balance)
        SELECT debit.workspace_id, debit.token_address, i.address, i.amount
        FROM debit, json_to_recordset(${input}::json) AS i(address text, amount numeric)
        ON CONFLICT (workspace_id, token_address, holder_address)
        DO UPDATE SET balance = h.balance + excluded.balance
      )
      UPDATE ${workspaces}
      SET action_count = action_count + 1, recipient_count = recipient_count + ${amounts.size}::int
      FROM debit WHERE ${workspaces.id} = debit.workspace_id
      RETURNING debit.balance::text AS balance`,
  ]);
  return sent![0]?.balance as string | undefined;
}

/** 없앤 뒤의 권한. 없애지 못했으면 undefined */
export async function removePermission(
  atomic: Atomic,
  visitor: Visitor,
  { address, owner, permission }: { address: string; owner: string; permission: Permission },
) {
  const column = sql.identifier(permissionColumns[permission].name);
  const results = sql.join(
    PERMISSIONS.map(
      (name) => sql`t.${sql.identifier(permissionColumns[name].name)} AS ${sql.identifier(name)}`,
    ),
    sql`, `,
  );
  const [, removed] = await atomic([
    lockWorkspace(visitor),
    sql`WITH token AS (
        UPDATE ${demoTokens} AS t SET ${column} = false
        FROM ${workspaces}
        WHERE ${canAct(visitor)} AND t.workspace_id = ${workspaces.id}
          AND t.address = ${address} AND t.owner_address = ${owner} AND t.${column}
        RETURNING t.workspace_id, ${results}
      )
      UPDATE ${workspaces} SET action_count = action_count + 1
      FROM token WHERE ${workspaces.id} = token.workspace_id
      RETURNING ${sql.join(PERMISSIONS.map((name) => sql`token.${sql.identifier(name)}`), sql`, `)}`,
  ]);
  return removed![0] as Permissions | undefined;
}

/** 링크를 전부 바꿨으면 true */
export async function replaceSocialLinks(
  atomic: Atomic,
  visitor: Visitor,
  { address, owner, links }: { address: string; owner: string; links: { type: string; url: string }[] },
) {
  const [, replaced] = await atomic([
    lockWorkspace(visitor),
    // 한 문장에서 지운 키를 다시 넣을 수 없어, 빠진 종류만 지우고 나머지는 덮어쓴다.
    sql`WITH token AS (
        SELECT t.workspace_id, t.address FROM ${demoTokens} AS t, ${workspaces}
        WHERE ${canAct(visitor)} AND t.workspace_id = ${workspaces.id}
          AND t.address = ${address} AND t.owner_address = ${owner}
      ),
      input AS (
        SELECT i.type, i.url
        FROM json_to_recordset(${JSON.stringify(links)}::json) AS i(type public.link_type, url text)
      ),
      removed AS (
        DELETE FROM ${demoSocialLinks} AS l USING token
        WHERE l.workspace_id = token.workspace_id AND l.token_address = token.address
          AND NOT EXISTS (SELECT 1 FROM input WHERE input.type = l.type)
      ),
      saved AS (
        INSERT INTO ${demoSocialLinks} (workspace_id, token_address, type, url)
        SELECT token.workspace_id, token.address, input.type, input.url FROM token, input
        ON CONFLICT (workspace_id, token_address, type) DO UPDATE SET url = excluded.url
      )
      UPDATE ${workspaces} SET action_count = action_count + 1
      FROM token WHERE ${workspaces.id} = token.workspace_id
      RETURNING ${workspaces.id}`,
  ]);
  return replaced!.length > 0;
}
