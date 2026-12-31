import { beforeAll, describe, expect, it } from "vitest";
import type { z } from "zod";
import { createApp, openApiDocument } from "../src/app";
import { ErrorSchema } from "../src/errors";
import { LaunchpadDetail, LaunchpadList, TokenDetail, TokenList, WalletTokenList } from "../src/schemas";
import { createSeededDb, HOLDER, LEMON, UNKNOWN } from "./helpers";

type Json = any;

describe("API 문서", () => {
  let app: ReturnType<typeof createApp>;
  let generated: Json;
  beforeAll(async () => {
    app = createApp(await createSeededDb());
    generated = await (await app.request("/api/openapi.json")).json();
  });

  it("미리 만든 문서가 지금 코드와 같다. 다르면 npm run openapi를 실행한다", () => {
    expect(generated).toEqual(JSON.parse(JSON.stringify(openApiDocument(app))));
  });

  it("문서 화면을 연다", async () => {
    const res = await app.request("/api/docs");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("/api/openapi.json");
  });

  it.each<[string, number, z.ZodObject]>([
    ["/api/tokens", 200, TokenList],
    [`/api/tokens/${LEMON}`, 200, TokenDetail],
    [`/api/tokens/${UNKNOWN}`, 404, ErrorSchema],
    ["/api/launchpads", 200, LaunchpadList],
    [`/api/launchpads/${LEMON}`, 200, LaunchpadDetail],
    [`/api/launchpads/0x1`, 400, ErrorSchema],
    [`/api/wallets/${HOLDER}/tokens`, 200, WalletTokenList],
  ])("%s 응답(%i)이 문서 형식과 같다", async (path, status, schema) => {
    const res = await app.request(path);
    expect(res.status).toBe(status);
    // 문서에 없는 필드가 있으면 실패한다.
    expect(schema.strict().safeParse(await res.json()).error).toBeUndefined();
  });
});
