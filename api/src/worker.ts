import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { createApp } from "./app";
import { createRpc, SEPOLIA_RPC } from "./chain/rpc";
import { clientKey } from "./client-key";
import type { Atomic } from "./db/atomic";

interface Env {
  /** `chain` 스키마만 읽고 쓰는 계정의 주소 */
  DATABASE_URL: string;
  /** 정하지 않으면 공개 RPC를 쓴다. */
  SEPOLIA_RPC_URL?: string;
  WRITE_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

function start(env: Env) {
  const db = drizzle(neon(env.DATABASE_URL));
  // 문장들을 한 번에 보내고, Neon이 한 트랜잭션으로 실행한다.
  const atomic: Atomic = async ([first, ...rest]) => {
    if (first) await db.batch([db.execute(first), ...rest.map((s) => db.execute(s))]);
  };
  return createApp(db, {
    atomic,
    rpc: createRpc(env.SEPOLIA_RPC_URL ?? SEPOLIA_RPC),
    allowWrite: async (c) =>
      (await env.WRITE_LIMITER?.limit({ key: clientKey(c.req.raw.headers) }))?.success ?? true,
  });
}

let app: ReturnType<typeof createApp> | undefined;

export default {
  fetch(request: Request, env: Env) {
    app ??= start(env);
    return app.fetch(request);
  },
};
