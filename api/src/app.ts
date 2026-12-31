import { OpenAPIHono } from "@hono/zod-openapi";
import type { Db } from "./db/schema";
import { errorResponse } from "./errors";
import { launchpadRoutes } from "./routes/launchpads";

export interface AppOptions {
  /** 샘플 일정의 기준 시각. 테스트에서 바꿔 쓴다. */
  now?: () => Date;
}

export function createApp(db: Db, options: AppOptions = {}) {
  const app = new OpenAPIHono({
    defaultHook: (result) => {
      if (!result.success) {
        return errorResponse(result.target === "param" ? "INVALID_ADDRESS" : "INVALID_QUERY");
      }
    },
  });

  app.use(async (c, next) => {
    if (c.req.method !== "GET" && c.req.method !== "HEAD") {
      return errorResponse("METHOD_NOT_ALLOWED", { Allow: "GET, HEAD" });
    }
    await next();
    c.header("Cache-Control", c.res.ok ? "public, max-age=60" : "no-store");
  });

  launchpadRoutes(app, db, options);

  app.notFound(() => errorResponse("NOT_FOUND"));
  app.onError((error) => {
    console.error(error);
    return errorResponse("INTERNAL_ERROR");
  });

  return app;
}
