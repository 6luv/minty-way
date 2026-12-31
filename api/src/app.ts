import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";
import type { Db } from "./db/schema";
import { inTransaction } from "./db/atomic";
import { createRpc, SEPOLIA_RPC } from "./chain/rpc";
import { ApiError, errorResponse } from "./errors";
import openApiJson from "./openapi.generated";
import { launchpadRoutes } from "./routes/launchpads";
import { socialLinkRoutes } from "./routes/social-links";
import { tokenRoutes } from "./routes/tokens";
import { transactionRoutes, type WriteDeps } from "./routes/transactions";
import { walletRoutes } from "./routes/wallets";

const description = `Sepolia 테스트넷에 만든 토큰과 런치패드를 조회하는 API입니다. 로그인 없이 사용할 수 있습니다.

- 거래는 방문자의 지갑이 직접 보냅니다. 이 API는 끝난 거래를 체인에서 확인해 저장하고, 개인키를 다루지 않습니다.
- 금액과 수량은 최소 단위의 정수를 문자열로 전달합니다. 1 ETH는 \`1000000000000000000\`입니다.
- 시각은 UTC 기준입니다.`;

const documentConfig = {
  openapi: "3.0.3",
  info: { title: "Minty Way API", version: "1.0.0", description },
  servers: [{ url: "/", description: "현재 주소" }],
  tags: [
    { name: "토큰", description: "토큰 정보, 권한, 보유자 조회" },
    { name: "런치패드", description: "런치패드 일정과 모집 정보 조회" },
    { name: "지갑", description: "지갑의 보유 토큰 조회" },
    { name: "거래", description: "Sepolia에서 끝난 거래의 확인과 반영" },
  ],
};

/** 정하지 않은 값은 로컬에서 바로 쓸 수 있는 기본값을 쓴다. */
export type AppOptions = Partial<Omit<WriteDeps, "db">>;

export const openApiDocument = (app: OpenAPIHono) => app.getOpenAPIDocument(documentConfig);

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
    await next();
    // 거래가 끝나면 바로 다시 읽으므로 저장해 두지 않는다. 문서는 배포할 때만 바뀐다.
    const isDocument = c.req.path === "/api/openapi.json" && c.res.ok;
    c.header("Cache-Control", isDocument ? "public, max-age=60" : "no-store");
  });

  const deps: WriteDeps = {
    db,
    atomic: options.atomic ?? inTransaction(db),
    rpc: options.rpc ?? createRpc(SEPOLIA_RPC),
    now: options.now ?? (() => new Date()),
    allowWrite: options.allowWrite ?? (async () => true),
  };
  tokenRoutes(app, db);
  launchpadRoutes(app, db);
  walletRoutes(app, db);
  transactionRoutes(app, deps);
  socialLinkRoutes(app, deps);

  // 문서를 만드는 데 CPU를 많이 써서, 배포하기 전에 만들어 둔 것을 보낸다.
  app.get("/api/openapi.json", (c) =>
    c.body(openApiJson, 200, { "Content-Type": "application/json" }),
  );
  app.get("/api/docs", swaggerUI({ url: "/api/openapi.json", title: "Minty Way API" }));

  app.notFound((c) =>
    c.req.method === "GET" || c.req.method === "HEAD"
      ? errorResponse("NOT_FOUND")
      : errorResponse("METHOD_NOT_ALLOWED"),
  );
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
