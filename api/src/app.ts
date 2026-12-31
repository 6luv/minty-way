import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { Db } from "./db/schema";
import { inTransaction, type Atomic } from "./db/workspace";
import { ApiError, errorResponse } from "./errors";
import openApiJson from "./openapi.generated";
import { launchpadRoutes } from "./routes/launchpads";
import { tokenRoutes } from "./routes/tokens";
import { walletRoutes } from "./routes/wallets";
import { workspaceRoutes, type WorkspaceDeps } from "./routes/workspace";
import { workspaceLaunchpadRoutes } from "./routes/workspace-launchpads";
import { workspaceTokenRoutes } from "./routes/workspace-tokens";

const description = `토큰과 런치패드를 조회하고, 나만의 체험 공간에서 실행해보는 API입니다. 로그인 없이 사용할 수 있습니다.

- 모든 데이터는 가상의 샘플이며 실제 토큰이나 판매를 뜻하지 않습니다.
- 체험 공간은 \`POST /api/workspace\`로 만들고 24시간 동안 쓸 수 있습니다. 쿠키로 구분하므로 이 화면에서도 바로 실행할 수 있습니다. 실제 거래는 일어나지 않습니다.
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
    { name: "체험 공간", description: "방문자마다 나뉜 데이터의 조회와 실행" },
  ],
};

export interface AppOptions {
  /** 샘플 일정의 기준 시각. 테스트에서 바꿔 쓴다. */
  now?: () => Date;
  /** 문장들을 한 트랜잭션으로 실행하는 방법. DB 연결 방식마다 다르다. */
  atomic?: Atomic;
  /** 체험 공간을 만들어도 되는지 확인한다. 한 사람이 몰아서 만드는 것을 줄인다. */
  allowCreate?: (c: Context) => Promise<boolean>;
}

export const openApiDocument = (app: OpenAPIHono) => app.getOpenAPIDocument(documentConfig);

const isWorkspace = (path: string) => path === "/api/workspace" || path.startsWith("/api/workspace/");

export function createApp(db: Db, options: AppOptions = {}) {
  const app = new OpenAPIHono({
    defaultHook: (result) => {
      if (result.success) return;
      if (result.target === "query") return errorResponse("INVALID_QUERY");
      const [issue] = result.error.issues;
      if (result.target === "param") {
        return errorResponse(issue?.path[0] === "address" ? "INVALID_ADDRESS" : "NOT_FOUND");
      }
      // 직접 정한 규칙에만 방문자에게 보여줄 이유가 있다.
      return errorResponse("INVALID_BODY", {
        message: issue?.code === "custom" ? issue.message : undefined,
      });
    },
  });

  app.use(async (c, next) => {
    if (isWorkspace(c.req.path)) {
      await next();
      c.header("Cache-Control", "private, no-store");
      return;
    }
    if (c.req.method !== "GET" && c.req.method !== "HEAD") {
      return errorResponse("METHOD_NOT_ALLOWED", { headers: { Allow: "GET, HEAD" } });
    }
    await next();
    c.header("Cache-Control", c.res.ok ? "public, max-age=60" : "no-store");
  });

  tokenRoutes(app, db);
  launchpadRoutes(app, db, options);
  walletRoutes(app, db);
  const deps: WorkspaceDeps = {
    db,
    atomic: options.atomic ?? inTransaction(db),
    now: options.now ?? (() => new Date()),
    allowCreate: options.allowCreate ?? (async () => true),
  };
  workspaceRoutes(app, deps);
  workspaceTokenRoutes(app, deps);
  workspaceLaunchpadRoutes(app, deps);

  // 문서를 만드는 데 CPU를 많이 써서, 배포하기 전에 만들어 둔 것을 보낸다.
  app.get("/api/openapi.json", (c) =>
    c.body(openApiJson, 200, { "Content-Type": "application/json" }),
  );
  app.get("/api/docs", swaggerUI({ url: "/api/openapi.json", title: "Minty Way API" }));

  app.notFound(() => errorResponse("NOT_FOUND"));
  app.onError((error) => {
    if (error instanceof ApiError) return errorResponse(error.code, { message: error.message });
    // 본문이 올바른 JSON이 아니거나(400) Content-Type이 다를 때(415)
    if (error instanceof HTTPException && (error.status === 400 || error.status === 415)) {
      return errorResponse("INVALID_BODY");
    }
    console.error(error);
    return errorResponse("INTERNAL_ERROR");
  });

  return app;
}
