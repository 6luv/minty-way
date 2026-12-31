/**
 * 방문자를 구분하는 주소. 저장하지 않는다.
 * Cloudflare는 x-real-ip와 cf-connecting-ip를 Vercel 서버의 주소로 채우므로, Vercel이 보낸 값을 먼저 쓴다.
 * API 주소로 바로 접속하면 이 값을 꾸밀 수 있다. 그때는 전체 개수 제한이 막는다.
 */
export const clientKey = (headers: Headers) =>
  headers.get("x-vercel-forwarded-for") ?? headers.get("cf-connecting-ip") ?? "unknown";
