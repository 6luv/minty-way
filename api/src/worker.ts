import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { createApp } from "./app";

interface Env {
  /** 조회 권한만 있는 계정의 주소 */
  DATABASE_URL: string;
}

let app: ReturnType<typeof createApp> | undefined;

export default {
  fetch(request: Request, env: Env) {
    app ??= createApp(drizzle(neon(env.DATABASE_URL)));
    return app.fetch(request);
  },
};
