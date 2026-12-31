import { describe, expect, it } from "vitest";
import { clientKey } from "../src/client-key";

describe("체험 공간 만들기를 제한할 방문자 구분", () => {
  it("Vercel을 거치면 서버가 아니라 방문자의 주소를 쓴다", () => {
    const from = (visitor: string) =>
      new Headers({
        "x-vercel-forwarded-for": visitor,
        // Cloudflare가 두 값을 모두 Vercel 서버의 주소로 채운다.
        "x-real-ip": "198.51.100.1",
        "cf-connecting-ip": "198.51.100.1",
      });
    expect(clientKey(from("203.0.113.1"))).toBe("203.0.113.1");
    expect(clientKey(from("203.0.113.2"))).toBe("203.0.113.2");
  });

  it("바로 접속하면 접속한 주소를 쓴다", () => {
    expect(clientKey(new Headers({ "cf-connecting-ip": "203.0.113.3" }))).toBe("203.0.113.3");
  });
});
