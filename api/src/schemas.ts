import { z } from "@hono/zod-openapi";

export const Address = z
  .string()
  .regex(/^0x[0-9a-f]{40}$/)
  .openapi("Address", { example: "0xde30000000000000000000000000000000000001" });

export const IntegerString = z
  .string()
  .regex(/^(0|[1-9][0-9]*)$/)
  .openapi("IntegerString", {
    description: "최소 단위의 정수 문자열",
    example: "1000000000000000000000000",
  });

export const ImageUrl = z.string().nullable().openapi("ImageUrl", {
  description: "이미지 주소. 없으면 null",
  example: "/samples/mint-leaf.svg",
});

/** 경로의 주소. 대소문자를 구분하지 않도록 소문자로 바꾼다. */
export const addressParam = (description: string, example: string) =>
  z.object({
    address: z
      .string()
      .regex(/^0x[0-9a-fA-F]{40}$/)
      .transform((value) => value.toLowerCase())
      .openapi({
        param: { name: "address", in: "path" },
        type: "string",
        description: `${description} 대소문자를 구분하지 않습니다.`,
        example,
      }),
  });

export const searchQuery = (description: string, example: string) =>
  z.object({
    q: z
      .string()
      .max(100)
      .optional()
      .openapi({
        param: { name: "q", in: "query" },
        description: `${description} 대소문자를 구분하지 않습니다.`,
        example,
      }),
  });
