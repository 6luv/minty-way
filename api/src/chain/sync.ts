import { and, eq, inArray, lt, lte, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import {
  launchpadAbi,
  launchpadCode,
  tokenAbi,
  tokenCode,
  type TokenKind,
} from "../../../vite/src/chain/actions";
import config from "../../../vite/src/chain/sepolia.json";
import type { Atomic } from "../db/atomic";
import { launchpads, tokenHolders, tokens, type Db } from "../db/schema";
import { ApiError } from "../errors";
import type { Rpc } from "./rpc";

const ZERO = `0x${"0".repeat(40)}`;
const MAX_INTEGER = 2_147_483_647n;
const TRANSFER = tokenAbi.getEvent("Transfer")!.topicHash;

const KIND_FLAGS = {
  meme: ["isOwnerChangeable"],
  basic: ["isMintable", "isBurnable", "isOwnerChangeable"],
  pro: [
    "isMintable",
    "isBurnable",
    "isFreezable",
    "isBlacklistable",
    "isRecoverable",
    "isOwnerChangeable",
  ],
} as const;

export interface SyncResult {
  status: "pending" | "confirmed" | "failed";
  /** 이 거래로 배포한 토큰이나, 판매를 연 토큰 */
  tokenAddress: string | null;
}

interface Deps {
  db: Db;
  atomic: Atomic;
  rpc: Rpc;
}

const lower = (value: unknown) => String(value).toLowerCase();
/** DB에 넣을 수 없는 널 문자를 빼고 길이를 맞춘다. 체인에는 어떤 글자든 넣을 수 있다. */
const clean = (value: string, max: number) =>
  [...value.replace(/\0/g, "").toWellFormed()].slice(0, max).join("");

/**
 * 끝난 거래를 체인에서 확인하고, 관련된 토큰과 런치패드의 상태를 다시 읽어 저장한다.
 * 보낸 사람의 말은 믿지 않는다. 종류와 판매 조건은 배포 거래의 코드로만 알아낸다.
 */
export async function syncTransaction(
  deps: Deps,
  hash: string,
  description = "",
): Promise<SyncResult> {
  const [transaction, receipt] = await deps.rpc([
    { method: "eth_getTransactionByHash", params: [hash] },
    { method: "eth_getTransactionReceipt", params: [hash] },
  ]);
  if (!transaction || !receipt) return { status: "pending", tokenAddress: null };
  if (receipt.status !== "0x1") return { status: "failed", tokenAddress: null };

  const block = Number(receipt.blockNumber);
  const created = receipt.contractAddress ? lower(receipt.contractAddress) : null;
  const kind = created ? findKind(transaction.input) : undefined;
  const isSale = created !== null && transaction.input.startsWith(launchpadCode);

  // 이 거래가 건드린 주소 중 우리가 아는 토큰과 런치패드를 찾는다.
  const touched = new Set<string>(receipt.logs.map((log: any) => lower(log.address)));
  if (transaction.to) touched.add(lower(transaction.to));
  const accounts = findAccounts(receipt.logs);
  for (const list of accounts.values()) for (const account of list) touched.add(account);

  const [knownTokens, knownSales] = await Promise.all([
    deps.db
      .select({ address: tokens.address, kind: tokens.kind })
      .from(tokens)
      .where(inArray(tokens.address, [...touched, ZERO])),
    deps.db
      .select({ address: launchpads.address })
      .from(launchpads)
      .where(inArray(launchpads.address, [...touched, ZERO])),
  ]);
  const found: { address: string; kind: TokenKind }[] = [...knownTokens];
  if (created && kind) found.push({ address: created, kind });

  const statements: SQL[] = [];
  for (const token of found) {
    statements.push(...(await readToken(deps, token, [...(accounts.get(token.address) ?? [])], block)));
  }
  for (const { address } of knownSales) statements.push(await readSale(deps.rpc, address, block));

  let tokenAddress = kind ? created : null;
  if (isSale) {
    const sale = await toLaunchpad(deps, created, transaction, block, clean(description.trim(), 1000));
    tokenAddress = sale.tokenAddress;
    statements.push(sale.statement);
  }
  await deps.atomic(statements);
  return { status: "confirmed", tokenAddress };
}

const findKind = (input: string) =>
  (Object.keys(tokenCode) as TokenKind[]).find((kind) => input.startsWith(tokenCode[kind]));

/** 토큰마다 이 거래에서 보내거나 받은 주소 */
function findAccounts(logs: any[]) {
  const accounts = new Map<string, Set<string>>();
  for (const { address, topics } of logs) {
    if (topics[0] !== TRANSFER || topics.length !== 3) continue;
    const token = lower(address);
    const list = accounts.get(token) ?? new Set();
    for (const topic of topics.slice(1)) list.add(`0x${topic.slice(26)}`.toLowerCase());
    list.delete(ZERO);
    accounts.set(token, list);
  }
  return accounts;
}

const at = (block: number) => `0x${block.toString(16)}`;

/** 그 블록의 상태를 읽는다. 여러 서버가 번갈아 답해도 같은 결과를 받는다. */
const readAll = async (rpc: Rpc, abi: typeof tokenAbi, to: string, block: number, calls: [string, ...unknown[]][]) => {
  const results = await rpc(
    calls.map(([method, ...args]) => ({
      method: "eth_call",
      params: [{ to, data: abi.encodeFunctionData(method, args) }, at(block)],
    })),
  );
  return results.map((data, i) => abi.decodeFunctionResult(calls[i]![0], data)[0]);
};

/** 문장만 만든다. 실행은 `atomic`이 한꺼번에 한다. */
async function readToken(
  { db, rpc }: Deps,
  { address, kind }: { address: string; kind: TokenKind },
  accounts: string[],
  block: number,
) {
  const flags = KIND_FLAGS[kind];
  const values = await readAll(rpc, tokenAbi, address, block, [
    ["name"],
    ["symbol"],
    ["totalSupply"],
    ["owner"],
    ...flags.map((flag): [string] => [flag]),
    ...accounts.map((account): [string, string] => ["balanceOf", account]),
  ]);
  const [name, symbol, totalSupply, owner] = values;
  const state = {
    totalSupply,
    ownerAddress: lower(owner),
    ...Object.fromEntries(flags.map((flag, i) => [flag, values[4 + i]])),
    syncedBlock: block,
  };

  const upsertToken = db.insert(tokens).values({
    address,
    kind,
    name: clean(name, 100) || "이름 없음",
    symbol: clean(symbol, 20) || "-",
    ...state,
  })
    .onConflictDoUpdate({ target: tokens.address, set: state, setWhere: lte(tokens.syncedBlock, block) })
    .getSQL();
  const upsertHolders = accounts.map((holderAddress, i) => {
    const balance = values[4 + flags.length + i];
    return db.insert(tokenHolders).values({ tokenAddress: address, holderAddress, balance, syncedBlock: block })
      .onConflictDoUpdate({
        target: [tokenHolders.tokenAddress, tokenHolders.holderAddress],
        set: { balance, syncedBlock: block },
        setWhere: lte(tokenHolders.syncedBlock, block),
      })
      .getSQL();
  });
  return [upsertToken, ...upsertHolders];
}

async function readSale(rpc: Rpc, address: string, block: number) {
  const [subscriberCount] = await readAll(rpc, launchpadAbi, address, block, [["getSubscribers"]]);
  return sql`UPDATE ${launchpads}
    SET subscriber_count = ${Number(subscriberCount)}, synced_block = ${block}
    WHERE ${and(eq(launchpads.address, address), lt(launchpads.syncedBlock, block))}`;
}

async function toLaunchpad(
  { db }: Deps,
  address: string,
  transaction: { input: string; from: string },
  block: number,
  description: string,
) {
  const args = launchpadAbi.getAbiCoder().decode(
    launchpadAbi.deploy.inputs,
    `0x${transaction.input.slice(launchpadCode.length)}`,
  );
  const [token, seller, treasury, ticketPrice, winningTickets, tokenPool, schedule] = args;
  const tokenAddress: string = lower(token);

  const [row] = await db
    .select({ owner: tokens.ownerAddress, sale: launchpads.address })
    .from(tokens)
    .leftJoin(launchpads, eq(launchpads.tokenAddress, tokens.address))
    .where(eq(tokens.address, tokenAddress));
  if (!row) throw new ApiError("TOKEN_NOT_FOUND");
  // 남의 토큰으로 판매 화면을 만들 수 없게 한다.
  const from = lower(transaction.from);
  if (row.owner !== from || lower(seller) !== from) throw new ApiError("NOT_TOKEN_OWNER");
  if (row.sale && row.sale !== address) throw new ApiError("LAUNCHPAD_EXISTS");

  const times = [...schedule].map((second: bigint) => new Date(Number(second) * 1000));
  if (
    lower(treasury) !== lower(config.treasury) ||
    winningTickets > MAX_INTEGER ||
    // 7만 년 뒤 같은 날짜는 저장할 수 없다.
    times.some((time) => !(time.getTime() < Date.UTC(9999, 0)))
  ) {
    throw new ApiError("INVALID_BODY", "이 서비스에서 만든 런치패드가 아닙니다.");
  }

  const values: typeof launchpads.$inferInsert = {
    tokenAddress,
    address,
    description,
    tokenPool,
    targetAmountWei: BigInt(ticketPrice) * BigInt(winningTickets),
    winningTickets: Number(winningTickets),
    subscriptionStartAt: times[0]!,
    subscriptionEndAt: times[1]!,
    ticketStartAt: times[2]!,
    ticketEndAt: times[3]!,
    lotteryStartAt: times[4]!,
    lotteryEndAt: times[5]!,
    redemptionAt: times[6]!,
    syncedBlock: block,
  };
  const statement = db.insert(launchpads).values(values).onConflictDoNothing().getSQL();
  return { tokenAddress, statement };
}
