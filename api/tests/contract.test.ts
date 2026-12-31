import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import type { z } from "zod";
import { createApp, openApiDocument } from "../src/app";
import { ErrorSchema } from "../src/errors";
import { LaunchpadDetail, LaunchpadList, TokenDetail, TokenList, WalletTokenList } from "../src/schemas";
import { createSeededDb, MINT_LEAF, SAMPLE_WALLET, UNKNOWN } from "./helpers";

type Json = any;

/** $ref와 allOf를 풀어, 적는 방식이 달라도 같은 내용이면 같게 만든다. */
function normalize(doc: Json, node: Json): Json {
  if (node.$ref) {
    const target = node.$ref.slice(2).split("/").reduce((at: Json, key: string) => at[key], doc);
    return normalize(doc, target);
  }
  const { allOf = [], description: _d, example: _e, properties, items, required, ...own } = node;
  const merged: Json = { ...own };
  const addProperties = (more: Json, names: string[] = []) => {
    if (more) merged.properties = { ...merged.properties, ...more };
    if (names.length > 0) merged.required = [...(merged.required ?? []), ...names].sort();
  };
  for (const part of allOf) {
    const { properties: p, required: r, ...rest } = normalize(doc, part);
    Object.assign(merged, rest);
    addProperties(p, r);
  }
  if (properties) {
    addProperties(
      Object.fromEntries(Object.entries(properties).map(([k, v]) => [k, normalize(doc, v)])),
    );
  }
  addProperties(undefined, required);
  if (items) merged.items = normalize(doc, items);
  return merged;
}

function summarize(doc: Json) {
  return Object.fromEntries(
    Object.entries<Json>(doc.paths)
      .filter(([path]) => !path.startsWith("/api/workspace"))
      .map(([path, methods]) => [
      path,
      Object.fromEntries(
        Object.entries<Json>(methods).map(([method, operation]) => [
          method,
          {
            operationId: operation.operationId,
            tags: operation.tags,
            parameters: operation.parameters.map((p: Json) => {
              const { $ref } = p;
              const param = $ref ? doc.components.parameters[$ref.split("/").at(-1)] : p;
              return {
                name: param.name,
                in: param.in,
                required: param.required ?? false,
                schema: normalize(doc, param.schema),
              };
            }),
            responses: Object.fromEntries(
              Object.entries<Json>(operation.responses).map(([status, response]) => {
                const target = response.$ref
                  ? doc.components.responses[response.$ref.split("/").at(-1)]
                  : response;
                return [status, normalize(doc, target.content["application/json"].schema)];
              }),
            ),
          },
        ]),
      ),
    ]),
  );
}

describe("API 문서", () => {
  let app: ReturnType<typeof createApp>;
  let generated: Json;
  beforeAll(async () => {
    app = createApp(await createSeededDb());
    generated = await (await app.request("/api/openapi.json")).json();
  });

  it("생성된 문서가 명세와 같다", async () => {
    const file = new URL("../../specs/001-public-demo/contracts/openapi.yaml", import.meta.url);
    const contract = parse(await readFile(file, "utf8"));
    expect(summarize(generated)).toEqual(summarize(contract));
  });

  it("미리 만든 문서가 지금 코드와 같다. 다르면 npm run openapi를 실행한다", () => {
    expect(generated).toEqual(JSON.parse(JSON.stringify(openApiDocument(app))));
  });

  it("체험 공간의 요청이 설계와 같다", async () => {
    const file = new URL("../../specs/003-demo-workspace/contracts/api.md", import.meta.url);
    const rows = (await readFile(file, "utf8")).matchAll(/^\| \d+ \| ([A-Z]+) \| (?:\(없음\)|`([^?`]+)[^`]*`) \|/gm);
    const designed = [...rows].map(([, method, path = ""]) => `${method} /api/workspace${path}`);
    const documented = Object.entries<Json>(generated.paths)
      .filter(([path]) => path.startsWith("/api/workspace"))
      .flatMap(([path, methods]) => Object.keys(methods).map((m) => `${m.toUpperCase()} ${path}`));
    expect(designed).toHaveLength(15);
    expect(documented.sort()).toEqual(designed.sort());
  });

  it("문서 화면을 연다", async () => {
    const res = await app.request("/api/docs");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("/api/openapi.json");
  });

  it.each<[string, number, z.ZodObject]>([
    ["/api/tokens", 200, TokenList],
    [`/api/tokens/${MINT_LEAF}`, 200, TokenDetail],
    [`/api/tokens/${UNKNOWN}`, 404, ErrorSchema],
    ["/api/launchpads", 200, LaunchpadList],
    [`/api/launchpads/${MINT_LEAF}`, 200, LaunchpadDetail],
    [`/api/launchpads/0x1`, 400, ErrorSchema],
    [`/api/wallets/${SAMPLE_WALLET}/tokens`, 200, WalletTokenList],
  ])("%s 응답(%i)이 문서 형식과 같다", async (path, status, schema) => {
    const res = await app.request(path);
    expect(res.status).toBe(status);
    // 문서에 없는 필드가 있으면 실패한다.
    expect(schema.strict().safeParse(await res.json()).error).toBeUndefined();
  });
});
