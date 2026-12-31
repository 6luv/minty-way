import { z } from "@hono/zod-openapi";

const errors = {
  INVALID_ADDRESS: { status: 400, message: "주소 형식이 올바르지 않습니다." },
  INVALID_QUERY: { status: 400, message: "검색어는 100자 이하로 입력해 주세요." },
  TOKEN_NOT_FOUND: { status: 404, message: "토큰을 찾을 수 없습니다." },
  LAUNCHPAD_NOT_FOUND: { status: 404, message: "런치패드를 찾을 수 없습니다." },
  NOT_FOUND: { status: 404, message: "요청한 경로를 찾을 수 없습니다." },
  METHOD_NOT_ALLOWED: { status: 405, message: "조회 요청만 사용할 수 있습니다." },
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

export const errorBody = (code: ErrorCode) => ({
  error: { code, message: errors[code].message },
});

export function errorResponse(code: ErrorCode, headers: Record<string, string> = {}) {
  return Response.json(errorBody(code), {
    status: errors[code].status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

/** API 문서에 넣을 오류 응답 정의 */
export const errorDoc = (code: ErrorCode, description: string) => ({
  description,
  content: { "application/json": { schema: ErrorSchema, example: errorBody(code) } },
});
