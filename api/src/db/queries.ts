import { and, asc, desc, eq, gt, ilike, or, type AnyColumn, type SQL } from "drizzle-orm";
import { launchpads, socialLinks, tokenHolders, tokens, type Db } from "./schema";

/** 읽을 테이블. 공용 샘플과 체험 공간이 같은 조회 함수를 쓴다. */
export interface Source {
  tokens: typeof tokens;
  launchpads: typeof launchpads;
  tokenHolders: typeof tokenHolders;
  socialLinks: typeof socialLinks;
  /** 체험 공간이면 그 공간의 행만 고르는 조건 */
  within?: (table: object) => SQL;
}

export const publicSource: Source = { tokens, launchpads, tokenHolders, socialLinks };

/** 입력한 글자가 들어 있는지 찾는다. `%`와 `_`도 일반 글자로 취급한다. */
function contains(columns: AnyColumn[], query: string | undefined) {
  const text = query?.trim();
  if (!text) return undefined;
  const pattern = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  return or(...columns.map((column) => ilike(column, pattern)));
}

export function findLaunchpads(db: Db, query?: string, source = publicSource) {
  const { launchpads, tokens, within } = source;
  return db
    .select({ launchpad: launchpads, token: tokens })
    .from(launchpads)
    .innerJoin(tokens, and(eq(tokens.address, launchpads.tokenAddress), within?.(tokens)))
    .where(and(contains([tokens.name, tokens.symbol], query), within?.(launchpads)))
    .orderBy(asc(tokens.name));
}

export async function findLaunchpad(db: Db, address: string, source = publicSource) {
  const { launchpads, tokens, within } = source;
  const [row] = await db
    .select({ launchpad: launchpads, token: tokens })
    .from(launchpads)
    .innerJoin(tokens, and(eq(tokens.address, launchpads.tokenAddress), within?.(tokens)))
    .where(and(eq(launchpads.tokenAddress, address), within?.(launchpads)));
  return row;
}

export function findSocialLinks(db: Db, address: string, source = publicSource) {
  const { socialLinks, within } = source;
  return db
    .select({ type: socialLinks.type, url: socialLinks.url })
    .from(socialLinks)
    .where(and(eq(socialLinks.tokenAddress, address), within?.(socialLinks)))
    .orderBy(asc(socialLinks.type));
}

export function findTokens(db: Db, query?: string, source = publicSource) {
  const { tokens, within } = source;
  return db
    .select()
    .from(tokens)
    .where(and(contains([tokens.name, tokens.symbol, tokens.address], query), within?.(tokens)))
    .orderBy(asc(tokens.name));
}

export async function findToken(db: Db, address: string, source = publicSource) {
  const { launchpads, tokens, within } = source;
  const [row] = await db
    .select({ token: tokens, launchpadAddress: launchpads.tokenAddress })
    .from(tokens)
    .leftJoin(launchpads, and(eq(launchpads.tokenAddress, tokens.address), within?.(launchpads)))
    .where(and(eq(tokens.address, address), within?.(tokens)));
  return row;
}

export function findHolders(db: Db, address: string, source = publicSource) {
  const { tokenHolders, within } = source;
  return db
    .select({ address: tokenHolders.holderAddress, balance: tokenHolders.balance })
    .from(tokenHolders)
    .where(
      and(
        eq(tokenHolders.tokenAddress, address),
        gt(tokenHolders.balance, 0n),
        within?.(tokenHolders),
      ),
    )
    .orderBy(desc(tokenHolders.balance), asc(tokenHolders.holderAddress));
}

export function findWalletTokens(db: Db, address: string, source = publicSource) {
  const { tokenHolders, tokens, within } = source;
  return db
    .select({ token: tokens, balance: tokenHolders.balance })
    .from(tokenHolders)
    .innerJoin(tokens, and(eq(tokens.address, tokenHolders.tokenAddress), within?.(tokens)))
    .where(
      and(
        eq(tokenHolders.holderAddress, address),
        gt(tokenHolders.balance, 0n),
        within?.(tokenHolders),
      ),
    )
    .orderBy(asc(tokens.name));
}
