import { OpenAPIHono } from "@hono/zod-openapi";
import type { Db } from "./db/schema";
import { errorResponse } from "./errors";

export interface AppOptions {
  /** 샘플 일정의 기준 시각. 테스트에서 바꿔 쓴다. */
  now?: () => Date;
}

export function createApp(_db: Db, _options: AppOptions = {}) {
  const app = new OpenAPIHono();

  app.use(async (c, next) => {
    if (c.req.method !== "GET" && c.req.method !== "HEAD") {
      return errorResponse("METHOD_NOT_ALLOWED", { Allow: "GET, HEAD" });
    }
    await next();
    if (c.res.ok) c.header("Cache-Control", "public, max-age=60");
  });

  app.notFound(() => errorResponse("NOT_FOUND"));
  app.onError((error) => {
    console.error(error);
    return errorResponse("INTERNAL_ERROR");
  });

  return app;
}
