import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/chain-node.ts",
    // 테스트 파일이 체인의 시각과 계정을 함께 쓴다.
    fileParallelism: false,
    testTimeout: 15_000,
  },
});
