import { createRoute, z, type OpenAPIHono } from "@hono/zod-openapi";
import { LIMITS } from "../db/demo-schema";
import { findHolders, findToken } from "../db/queries";
import type { Db } from "../db/schema";
import { workspaceSource, type Visitor } from "../db/workspace";
import {
  insertToken,
  PERMISSIONS,
  removePermission,
  replaceSocialLinks,
  transferTokens,
  type Permission,
  type Permissions,
} from "../db/workspace-tokens";
import { ApiError, errorBody, errorDoc } from "../errors";
import { IntegerString, SocialLink, TokenDetail, TokenSummary } from "../schemas";
import {
  commonErrors,
  json,
  requireActionable,
  SAMPLE_WALLET,
  TAG,
  tokenParam,
  visitorOf,
  type WorkspaceDeps,
} from "./workspace";

const KIND_PERMISSIONS: Record<"meme" | "basic" | "pro", readonly Permission[]> = {
  meme: [],
  basic: ["mintable", "burnable", "ownerChangeable"],
  pro: PERMISSIONS,
};

/** refine의 문구는 방문자에게 보인다. 따로 정한 이유가 없으면 기본 문구를 쓴다. */
const INVALID = errorBody("INVALID_BODY").error.message;

/** 보이는 글자 수로 센다. DB에 넣을 수 없는 널 문자와 짝이 없는 서로게이트는 거절한다. */
const isText = (value: string, max: number) =>
  value.length > 0 && [...value].length <= max && !/[\0\p{Cs}]/u.test(value);

const text = (max: number, example: string) =>
  z
    .string()
    .trim()
    .refine((value) => isText(value, max), INVALID)
    .openapi({ minLength: 1, maxLength: max, example });

const positiveInteger = (description: string, example: string) =>
  z
    .string()
    .regex(/^[1-9][0-9]{0,77}$/)
    .openapi({ description: `${description}. 최소 단위의 정수 문자열, 최대 78자리`, example });

const bodyAddress = (description: string, example: string) =>
  z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .toLowerCase()
    .openapi({ description: `${description} 대소문자를 구분하지 않습니다.`, example });

const jsonBody = <T extends z.ZodType>(schema: T) => ({
  body: { required: true, content: { "application/json": { schema } } },
});

const CreateToken = z
  .strictObject({
    kind: z.enum(["meme", "basic", "pro"]).openapi({ example: "pro" }),
    name: text(100, "Lemon Tea"),
    symbol: text(20, "LTEA"),
    totalSupply: positiveInteger("발행량", "1000000000000000000000000"),
    ownerAddress: bodyAddress(
      "소유자 주소. 없으면 샘플 지갑. meme은 샘플 지갑만 가능합니다.",
      SAMPLE_WALLET,
    ).optional(),
  })
  .refine(
    ({ kind, ownerAddress = SAMPLE_WALLET }) => kind !== "meme" || ownerAddress === SAMPLE_WALLET,
    INVALID,
  )
  .openapi("CreateTokenRequest");

const Transfers = z
  .strictObject({
    recipients: z
      .array(
        z.strictObject({
          address: bodyAddress(
            "받는 주소. 같은 주소는 수량을 합칩니다.",
            "0xde300000000000000000000000000000000000a1",
          ).refine((address) => address !== SAMPLE_WALLET, "자기 주소로는 보낼 수 없습니다."),
          amount: positiveInteger("보낼 수량", "30000000000000000000"),
        }),
      )
      .min(1)
      .max(LIMITS.recipientsPerTransfer),
  })
  .openapi("TransferRequest");

const TransferResult = z
  .object({
    balance: IntegerString.openapi({
      description: "샘플 지갑에 남은 잔액",
      example: "40000000000000000000",
    }),
    recipientCount: z.int().min(1).openapi({ description: "합친 뒤의 주소 수", example: 2 }),
  })
  .openapi("TransferResult");

const isLink = (url: string) =>
  isText(url, 300) && /^https:\/\/\S+$/.test(url) && URL.canParse(url);

const SocialLinksRequest = z
  .strictObject({
    socialLinks: z
      .array(
        z.strictObject({
          type: SocialLink.shape.type,
          url: z
            .string()
            .trim()
            .refine(isLink, "링크는 https://로 시작하는 300자 이하의 주소여야 합니다.")
            .openapi({
              format: "uri",
              pattern: "^https://",
              maxLength: 300,
              example: "https://example.com/lemon-tea",
            }),
        }),
      )
      .refine((links) => new Set(links.map(({ type }) => type)).size === links.length, INVALID)
      .openapi({ description: "종류마다 하나씩. 빈 배열이면 모두 지웁니다." }),
  })
  .openapi("SocialLinksRequest");

const createTokenRoute = createRoute({
  method: "post",
  path: "/api/workspace/tokens",
  operationId: "createWorkspaceToken",
  tags: [TAG],
  summary: "토큰 만들기",
  description:
    "발행량 전부를 샘플 지갑에 넣습니다. 권한은 종류로 정합니다. 다시 보내면 토큰이 하나 더 만들어질 수 있습니다.",
  request: jsonBody(CreateToken),
  responses: {
    201: json("만든 토큰", TokenDetail),
    400: errorDoc("INVALID_BODY", "본문이 잘못됨"),
    429: errorDoc("ACTION_LIMIT", "실행 200번 또는 만든 토큰 5개를 모두 사용함"),
    ...commonErrors,
  },
});

const transferRoute = createRoute({
  method: "post",
  path: "/api/workspace/tokens/{address}/transfers",
  operationId: "transferWorkspaceToken",
  tags: [TAG],
  summary: "여러 주소로 전송",
  description:
    "샘플 지갑의 토큰을 보냅니다. 모두 성공하거나 모두 실패합니다. 다시 보내면 두 번 전송될 수 있습니다.",
  request: { params: tokenParam, ...jsonBody(Transfers) },
  responses: {
    200: json("전송 결과", TransferResult),
    400: errorDoc("INVALID_BODY", "`INVALID_ADDRESS`: 주소 형식이 잘못됨, `INVALID_BODY`: 본문이 잘못됨"),
    404: errorDoc("TOKEN_NOT_FOUND", "토큰을 찾을 수 없음"),
    409: errorDoc("INSUFFICIENT_BALANCE", "토큰 잔액이 부족함"),
    429: errorDoc("ACTION_LIMIT", "실행 200번 또는 보낸 주소 누적 500개를 넘음"),
    ...commonErrors,
  },
});

const removePermissionRoute = createRoute({
  method: "delete",
  path: "/api/workspace/tokens/{address}/permissions/{permission}",
  operationId: "removeWorkspaceTokenPermission",
  tags: [TAG],
  summary: "권한 없애기",
  description: "내가 소유한 토큰의 권한을 없앱니다. 되돌리기 전에는 다시 켤 수 없습니다.",
  request: {
    params: tokenParam.extend({
      permission: z.enum(PERMISSIONS).openapi({
        param: { name: "permission", in: "path" },
        description: "없앨 권한",
        example: "mintable",
      }),
    }),
  },
  responses: {
    200: json("남은 권한", z.object({ permissions: TokenSummary.shape.permissions })),
    400: errorDoc("INVALID_ADDRESS", "주소 형식이 잘못됨"),
    403: errorDoc("NOT_TOKEN_OWNER", "토큰 소유자가 아님"),
    404: errorDoc("TOKEN_NOT_FOUND", "`NOT_FOUND`: 없는 권한 이름, `TOKEN_NOT_FOUND`: 토큰을 찾을 수 없음"),
    409: errorDoc("PERMISSION_ALREADY_REMOVED", "이미 없는 권한"),
    429: errorDoc("ACTION_LIMIT", "실행 한도를 모두 사용함"),
    ...commonErrors,
  },
});

const socialLinksRoute = createRoute({
  method: "put",
  path: "/api/workspace/tokens/{address}/social-links",
  operationId: "replaceWorkspaceTokenSocialLinks",
  tags: [TAG],
  summary: "소셜 링크 전체 바꾸기",
  description: "내가 소유한 토큰의 링크를 보낸 목록으로 전부 바꿉니다. 빠진 종류는 지워집니다.",
  request: { params: tokenParam, ...jsonBody(SocialLinksRequest) },
  responses: {
    200: json("저장된 소셜 링크", z.object({ socialLinks: z.array(SocialLink) })),
    400: errorDoc("INVALID_BODY", "`INVALID_ADDRESS`: 주소 형식이 잘못됨, `INVALID_BODY`: 본문이 잘못됨"),
    403: errorDoc("NOT_TOKEN_OWNER", "토큰 소유자가 아님"),
    404: errorDoc("TOKEN_NOT_FOUND", "토큰을 찾을 수 없음"),
    429: errorDoc("ACTION_LIMIT", "실행 한도를 모두 사용함"),
    ...commonErrors,
  },
});

function randomAddress() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return `0x${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

async function requireToken(db: Db, visitor: Visitor, address: string) {
  const row = await findToken(db, address, workspaceSource(visitor));
  if (!row) throw new ApiError("TOKEN_NOT_FOUND");
  return row.token;
}

async function requireOwnToken(db: Db, visitor: Visitor, address: string) {
  await requireActionable(db, visitor);
  const token = await requireToken(db, visitor, address);
  if (token.ownerAddress !== SAMPLE_WALLET) throw new ApiError("NOT_TOKEN_OWNER");
}

export function workspaceTokenRoutes(app: OpenAPIHono, { db, atomic, now }: WorkspaceDeps) {
  app.openapi(createTokenRoute, async (c) => {
    const { ownerAddress = SAMPLE_WALLET, ...input } = c.req.valid("json");
    const visitor = await visitorOf(c, now());
    const permissions = Object.fromEntries(
      PERMISSIONS.map((name) => [name, KIND_PERMISSIONS[input.kind].includes(name)]),
    ) as Permissions;
    const token = { ...input, address: randomAddress(), ownerAddress, permissions };

    if (!(await insertToken(atomic, visitor, token, SAMPLE_WALLET))) {
      const { tokenCount } = await requireActionable(db, visitor);
      if (tokenCount >= LIMITS.createdTokens) {
        throw new ApiError("ACTION_LIMIT", "토큰은 5개까지 만들 수 있습니다.");
      }
      throw new Error("토큰을 만들지 못한 이유를 찾지 못했습니다.");
    }
    return c.json(
      {
        ...token,
        imageUrl: null,
        decimals: 18,
        holders: [{ address: SAMPLE_WALLET, balance: token.totalSupply, percentage: 100 }],
        socialLinks: [],
        hasLaunchpad: false,
      },
      201,
    );
  });

  app.openapi(transferRoute, async (c) => {
    const { address } = c.req.valid("param");
    const visitor = await visitorOf(c, now());
    const amounts = new Map<string, bigint>();
    let total = 0n;
    for (const recipient of c.req.valid("json").recipients) {
      const amount = BigInt(recipient.amount);
      amounts.set(recipient.address, (amounts.get(recipient.address) ?? 0n) + amount);
      total += amount;
    }

    const transfer = { tokenAddress: address, sender: SAMPLE_WALLET, amounts, total };
    const balance = await transferTokens(atomic, visitor, transfer);
    if (balance === undefined) {
      const { recipientCount } = await requireActionable(db, visitor);
      if (recipientCount + amounts.size > LIMITS.recipients) {
        throw new ApiError("ACTION_LIMIT", "보낼 수 있는 주소 500개를 넘었습니다.");
      }
      await requireToken(db, visitor, address);
      const holders = await findHolders(db, address, workspaceSource(visitor));
      const held = holders.find((holder) => holder.address === SAMPLE_WALLET)?.balance ?? 0n;
      if (held < total) throw new ApiError("INSUFFICIENT_BALANCE");
      throw new Error("전송하지 못한 이유를 찾지 못했습니다.");
    }
    return c.json({ balance, recipientCount: amounts.size }, 200);
  });

  app.openapi(removePermissionRoute, async (c) => {
    const { address, permission } = c.req.valid("param");
    const visitor = await visitorOf(c, now());
    const permissions = await removePermission(atomic, visitor, {
      address,
      owner: SAMPLE_WALLET,
      permission,
    });
    if (!permissions) {
      await requireOwnToken(db, visitor, address);
      // 권한은 다시 켜지지 않으므로, 남은 이유는 이미 없는 경우뿐이다.
      throw new ApiError("PERMISSION_ALREADY_REMOVED");
    }
    return c.json({ permissions }, 200);
  });

  app.openapi(socialLinksRoute, async (c) => {
    const { address } = c.req.valid("param");
    const { socialLinks } = c.req.valid("json");
    const visitor = await visitorOf(c, now());
    const link = { address, owner: SAMPLE_WALLET, links: socialLinks };
    if (!(await replaceSocialLinks(atomic, visitor, link))) {
      await requireOwnToken(db, visitor, address);
      throw new Error("소셜 링크를 바꾸지 못한 이유를 찾지 못했습니다.");
    }
    return c.json({ socialLinks }, 200);
  });
}
