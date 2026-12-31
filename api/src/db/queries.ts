import { asc, eq, ilike, or, type AnyColumn } from "drizzle-orm";
import { launchpads, socialLinks, tokens, type Db } from "./schema";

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
    .where(contains([tokens.name, tokens.symbol], query))
    .orderBy(asc(tokens.name));
}

export async function findLaunchpad(db: Db, address: string) {
  const [row] = await db
    .select({ launchpad: launchpads, token: tokens })
    .from(launchpads)
    .innerJoin(tokens, eq(tokens.address, launchpads.tokenAddress))
    .where(eq(launchpads.tokenAddress, address));
  return row;
}

export function findSocialLinks(db: Db, address: string) {
  return db
    .select({ type: socialLinks.type, url: socialLinks.url })
    .from(socialLinks)
    .where(eq(socialLinks.tokenAddress, address))
    .orderBy(asc(socialLinks.type));
}
