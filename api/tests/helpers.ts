import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { seed } from "../src/db/seed";

export async function createEmptyDb() {
  const db = drizzle(new PGlite());
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
  return db;
}

export async function createSeededDb() {
  const db = await createEmptyDb();
  await seed(db);
  return db;
}

export const MINT_LEAF = "0xde30000000000000000000000000000000000001";
export const PAPER_BOAT = "0xde30000000000000000000000000000000000002";
export const TINY_FOX = "0xde30000000000000000000000000000000000005";
export const UNKNOWN = "0x1111111111111111111111111111111111111111";
export const SAMPLE_WALLET = "0xde300000000000000000000000000000000000ff";
