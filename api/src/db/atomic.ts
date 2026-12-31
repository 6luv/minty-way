import type { SQL } from "drizzle-orm";
import type { Db } from "./schema";

/**
 * 문장들을 한 트랜잭션으로 실행한다.
 * Neon HTTP는 미리 정한 문장 묶음만 트랜잭션으로 보낼 수 있다.
 */
export type Atomic = (statements: SQL[]) => Promise<void>;

export const inTransaction =
  (db: Db): Atomic =>
  (statements) =>
    db.transaction(async (tx) => {
      for (const statement of statements) await tx.execute(statement);
    });
