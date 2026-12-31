import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/db/schema.ts", "./src/db/demo-schema.ts"],
  out: "./drizzle",
  // 테이블을 만들 수 있는 계정의 주소. API가 쓰는 DATABASE_URL과 구분한다.
  dbCredentials: { url: process.env.ADMIN_DATABASE_URL ?? "" },
});
