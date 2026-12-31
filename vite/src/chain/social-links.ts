/** 소유자가 지갑으로 서명하는 문장. API가 같은 문장을 만들어 서명한 주소를 확인한다. */
export const socialLinksMessage = (
  token: string,
  links: { type: string; url: string }[],
  issuedAt: string
) =>
  [
    "Minty Way 소셜 링크를 바꿉니다.",
    "가스비는 들지 않습니다.",
    "",
    `토큰: ${token.toLowerCase()}`,
    ...links.map(({ type, url }) => `${type}: ${url}`),
    `시각: ${issuedAt}`,
  ].join("\n");
