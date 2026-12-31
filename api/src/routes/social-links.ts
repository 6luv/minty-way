import { createRoute, z, type OpenAPIHono } from "@hono/zod-openapi";
import { eq } from "drizzle-orm";
import { verifyMessage } from "ethers";
import { socialLinksMessage } from "../../../vite/src/chain/social-links";
import { findToken } from "../db/queries";
import { socialLinks } from "../db/schema";
import { ApiError, errorDoc } from "../errors";
import { addressParam, SocialLink } from "../schemas";
import type { WriteDeps } from "./transactions";

const VALID_MS = 10 * 60 * 1000;

const isLink = (url: string) =>
  url.length <= 300 && /^https:\/\/[^\s\0]+$/.test(url) && url.isWellFormed() && URL.canParse(url);

const Body = z
  .strictObject({
    socialLinks: z
      .array(
        z.strictObject({
          type: SocialLink.shape.type,
          url: z
            .string()
            .refine(isLink, "링크는 https://로 시작하는 300자 이하의 주소여야 합니다.")
            .openapi({ format: "uri", pattern: "^https://", maxLength: 300, example: "https://example.com" }),
        }),
      )
      .refine(
        (links) => new Set(links.map(({ type }) => type)).size === links.length,
        "링크는 종류마다 하나만 넣을 수 있습니다.",
      ),
    issuedAt: z.iso.datetime().openapi({ example: "2027-01-01T00:00:00.000Z" }),
    signature: z
      .string()
      .regex(/^0x[0-9a-fA-F]{130}$/)
      .openapi({ description: "소유자가 링크 목록과 시각에 서명한 값", example: `0x${"ab".repeat(65)}` }),
  })
  .openapi("SocialLinksRequest");

const replaceRoute = createRoute({
  method: "put",
  path: "/api/tokens/{address}/social-links",
  operationId: "replaceSocialLinks",
  tags: ["토큰"],
  summary: "소셜 링크 전체 바꾸기",
  description: "토큰 소유자가 지갑으로 서명한 목록으로 바꿉니다. 빠진 종류는 지워집니다. 서명은 10분 동안 쓸 수 있습니다.",
  request: {
    params: addressParam("토큰 주소.", "0xde30000000000000000000000000000000000001"),
    body: { required: true, content: { "application/json": { schema: Body } } },
  },
  responses: {
    200: {
      description: "저장된 소셜 링크",
      content: { "application/json": { schema: z.object({ socialLinks: z.array(SocialLink) }) } },
    },
    400: errorDoc("INVALID_BODY", "주소 형식(INVALID_ADDRESS)이나 본문이 잘못됨"),
    401: errorDoc("INVALID_SIGNATURE", "소유자의 서명이 아니거나 시간이 지남"),
    404: errorDoc("TOKEN_NOT_FOUND", "토큰을 찾을 수 없음"),
    429: errorDoc("RATE_LIMITED", "요청이 너무 많음"),
    500: errorDoc("INTERNAL_ERROR", "서버 오류"),
  },
});

const signerOf = (message: string, signature: string) => {
  try {
    return verifyMessage(message, signature).toLowerCase();
  } catch {
    return null;
  }
};

export function socialLinkRoutes(app: OpenAPIHono, { db, atomic, now, allowWrite }: WriteDeps) {
  app.openapi(replaceRoute, async (c) => {
    if (!(await allowWrite(c))) throw new ApiError("RATE_LIMITED");
    const { address } = c.req.valid("param");
    const { socialLinks: links, issuedAt, signature } = c.req.valid("json");

    const row = await findToken(db, address);
    if (!row) throw new ApiError("TOKEN_NOT_FOUND");
    const signer = signerOf(socialLinksMessage(address, links, issuedAt), signature);
    if (
      signer !== row.token.ownerAddress ||
      Math.abs(now().getTime() - Date.parse(issuedAt)) > VALID_MS
    ) {
      throw new ApiError("INVALID_SIGNATURE");
    }

    const clear = db.delete(socialLinks).where(eq(socialLinks.tokenAddress, address)).getSQL();
    const add = links.map((link) =>
      db.insert(socialLinks).values({ tokenAddress: address, ...link }).getSQL(),
    );
    await atomic([clear, ...add]);
    return c.json({ socialLinks: links }, 200);
  });
}
