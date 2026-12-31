import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Db } from "./db/schema";
import { errorResponse } from "./errors";
import { launchpadRoutes } from "./routes/launchpads";
import { tokenRoutes } from "./routes/tokens";
import { walletRoutes } from "./routes/wallets";

const description = `토큰과 런치패드를 조회하는 읽기 전용 API입니다. 로그인 없이 사용할 수 있습니다.

- 모든 데이터는 가상의 샘플이며 실제 토큰이나 판매를 뜻하지 않습니다.
- 금액과 수량은 최소 단위의 정수를 문자열로 전달합니다. 1 ETH는 \`1000000000000000000\`입니다.
- 시각은 UTC 기준입니다. 샘플 런치패드의 일정은 진행 단계를 유지하도록 매일 바뀝니다.`;

const documentConfig = {
  openapi: "3.0.3",
  info: { title: "Minty Way API", version: "1.0.0", description },
  servers: [{ url: "/", description: "현재 주소" }],
  tags: [
    { name: "토큰", description: "토큰 정보, 권한, 보유자 조회" },
    { name: "런치패드", description: "런치패드 일정과 모집 정보 조회" },
    { name: "지갑", description: "지갑의 보유 토큰 조회" },
  ],
};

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

  tokenRoutes(app, db);
  launchpadRoutes(app, db, options);
  walletRoutes(app, db);

  // 문서를 만드는 데 CPU를 많이 써서, 처음 요청될 때 한 번만 만들어 둔다.
  let spec: string | undefined;
  app.get("/api/openapi.json", (c) => {
    spec ??= JSON.stringify(app.getOpenAPIDocument(documentConfig));
    return c.body(spec, 200, { "Content-Type": "application/json" });
  });
  app.get("/api/docs", swaggerUI({ url: "/api/openapi.json", title: "Minty Way API" }));

  app.notFound(() => errorResponse("NOT_FOUND"));
  app.onError((error) => {
    console.error(error);
    return errorResponse("INTERNAL_ERROR");
  });

  return app;
}
