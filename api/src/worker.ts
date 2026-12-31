import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { createApp } from "./app";
import { clientKey } from "./client-key";
import { deleteExpiredWorkspaces, type Atomic } from "./db/workspace";

interface Env {
  /** 공용 샘플은 조회만, 체험 공간은 수정도 할 수 있는 계정의 주소 */
  DATABASE_URL: string;
  /** 한 사람이 체험 공간을 몰아서 만드는 것을 줄인다. */
  CREATE_LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const connect = (env: Env) => drizzle(neon(env.DATABASE_URL));

function start(env: Env) {
  const db = connect(env);
  // 문장들을 한 번에 보내고, Neon이 한 트랜잭션으로 실행한다.
  const atomic: Atomic = async ([first, ...rest]) => {
    if (!first) return [];
    const results = await db.batch([db.execute(first), ...rest.map((s) => db.execute(s))]);
    return results.map((result) => result.rows);
  };
  return createApp(db, {
    atomic,
    allowCreate: async (c) =>
      (await env.CREATE_LIMITER?.limit({ key: clientKey(c.req.raw.headers) }))?.success ?? true,
  });
}

let app: ReturnType<typeof createApp> | undefined;

export default {
  fetch(request: Request, env: Env) {
    app ??= start(env);
    return app.fetch(request);
  },
  async scheduled(_event: unknown, env: Env) {
    await deleteExpiredWorkspaces(connect(env), new Date());
  },
};
