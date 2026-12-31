import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { createApp } from "./app";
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
    allowCreate: async (c) => {
      // Vercel을 거치면 방문자의 주소는 x-real-ip에 있다. 저장하지 않는다.
      const key = c.req.header("x-real-ip") ?? c.req.header("cf-connecting-ip") ?? "unknown";
      return (await env.CREATE_LIMITER?.limit({ key }))?.success ?? true;
    },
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
