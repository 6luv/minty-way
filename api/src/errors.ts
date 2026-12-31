import { z } from "@hono/zod-openapi";

const errors = {
  INVALID_ADDRESS: { status: 400, message: "주소 형식이 올바르지 않습니다." },
  INVALID_QUERY: { status: 400, message: "검색어는 100자 이하로 입력해 주세요." },
  INVALID_BODY: { status: 400, message: "입력한 내용을 확인해 주세요." },
  INVALID_SIGNATURE: { status: 401, message: "토큰 소유자의 서명이 아니거나 시간이 지났습니다." },
  NOT_TOKEN_OWNER: { status: 403, message: "토큰 소유자만 할 수 있습니다." },
  TOKEN_NOT_FOUND: { status: 404, message: "토큰을 찾을 수 없습니다." },
  LAUNCHPAD_NOT_FOUND: { status: 404, message: "런치패드를 찾을 수 없습니다." },
  NOT_FOUND: { status: 404, message: "요청한 경로를 찾을 수 없습니다." },
  METHOD_NOT_ALLOWED: { status: 405, message: "사용할 수 없는 요청 방식입니다." },
  LAUNCHPAD_EXISTS: { status: 409, message: "이미 런치패드가 있는 토큰입니다." },
  RATE_LIMITED: { status: 429, message: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." },
  INTERNAL_ERROR: { status: 500, message: "잠시 후 다시 시도해 주세요." },
} as const;

export type ErrorCode = keyof typeof errors;

export const ErrorSchema = z
  .object({
    error: z.object({
      code: z.enum(Object.keys(errors) as [ErrorCode, ...ErrorCode[]]),
      message: z.string(),
    }),
  })
  .openapi("Error");

export const errorBody = (code: ErrorCode, message: string = errors[code].message) => ({
  error: { code, message },
});

/** 처리 도중 던지면 app.onError가 오류 응답으로 바꾼다. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string = errors[code].message,
  ) {
    super(message);
  }
}

export function errorResponse(
  code: ErrorCode,
  { headers, message }: { headers?: Record<string, string>; message?: string } = {},
) {
  return Response.json(errorBody(code, message), {
    status: errors[code].status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

/** API 문서에 넣을 오류 응답 정의 */
export const errorDoc = (code: ErrorCode, description: string) => ({
  description,
  content: { "application/json": { schema: ErrorSchema, example: errorBody(code) } },
});
