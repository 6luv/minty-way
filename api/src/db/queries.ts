import { and, asc, desc, eq, gt, ilike, or, type AnyColumn } from "drizzle-orm";
import { launchpads, socialLinks, tokenHolders, tokens, type Db } from "./schema";

/** 내린 토큰은 어디에서도 보이지 않는다. */
const isVisible = eq(tokens.isHidden, false);

/** 입력한 글자가 들어 있는지 찾는다. `%`와 `_`도 일반 글자로 취급한다. */
function contains(columns: AnyColumn[], query: string | undefined) {
  const text = query?.trim();
  if (!text) return undefined;
  const pattern = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  return or(...columns.map((column) => ilike(column, pattern)));
}

export function findLaunchpads(db: Db, query?: string) {
  return db
    .select({ launchpad: launchpads, token: tokens })
    .from(launchpads)
    .innerJoin(tokens, eq(tokens.address, launchpads.tokenAddress))
    .where(and(contains([tokens.name, tokens.symbol], query), isVisible))
    .orderBy(asc(tokens.name));
}

export async function findLaunchpad(db: Db, address: string) {
  const [row] = await db
    .select({ launchpad: launchpads, token: tokens })
    .from(launchpads)
    .innerJoin(tokens, eq(tokens.address, launchpads.tokenAddress))
    .where(and(eq(launchpads.tokenAddress, address), isVisible));
  return row;
}

export function findSocialLinks(db: Db, address: string) {
  return db
    .select({ type: socialLinks.type, url: socialLinks.url })
    .from(socialLinks)
    .where(eq(socialLinks.tokenAddress, address))
    .orderBy(asc(socialLinks.type));
}

export function findTokens(db: Db, query?: string) {
  return db
    .select()
    .from(tokens)
    .where(and(contains([tokens.name, tokens.symbol, tokens.address], query), isVisible))
    .orderBy(asc(tokens.name));
}

export async function findToken(db: Db, address: string) {
  const [row] = await db
    .select({ token: tokens, launchpadAddress: launchpads.tokenAddress })
    .from(tokens)
    .leftJoin(launchpads, eq(launchpads.tokenAddress, tokens.address))
    .where(and(eq(tokens.address, address), isVisible));
  return row;
}

export function findHolders(db: Db, address: string) {
  return db
    .select({ address: tokenHolders.holderAddress, balance: tokenHolders.balance })
    .from(tokenHolders)
    .where(
      and(
        eq(tokenHolders.tokenAddress, address),
        gt(tokenHolders.balance, 0n),
      ),
    )
    .orderBy(desc(tokenHolders.balance), asc(tokenHolders.holderAddress));
}

export function findWalletTokens(db: Db, address: string) {
  return db
    .select({ token: tokens, balance: tokenHolders.balance })
    .from(tokenHolders)
    .innerJoin(tokens, eq(tokens.address, tokenHolders.tokenAddress))
    .where(
      and(
        eq(tokenHolders.holderAddress, address),
        gt(tokenHolders.balance, 0n),
        isVisible,
      ),
    )
    .orderBy(asc(tokens.name));
}
