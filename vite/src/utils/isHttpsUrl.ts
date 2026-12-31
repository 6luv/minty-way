/** `javascript:` 같은 주소가 링크로 열리지 않도록 https 주소만 허용한다. */
export const isHttpsUrl = (text: string) => {
  try {
    return text.startsWith("https://") && !!new URL(text);
  } catch {
    return false;
  }
};
