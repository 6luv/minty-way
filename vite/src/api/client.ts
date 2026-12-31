export class ApiError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const connectionError = () =>
  new ApiError("CONNECTION_FAILED", "데이터를 불러오지 못했습니다.");

/** 실패하면 언제나 서버의 코드와 메시지를 담은 `ApiError`를 던진다. */
export const requestJson = async <T>(
  path: string,
  init?: RequestInit
): Promise<T> => {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(path, init);
    body = await response.json();
  } catch {
    throw connectionError();
  }

  if (response.ok) return body as T;

  const error = (body as { error?: { code: string; message: string } } | null)
    ?.error;
  throw error ? new ApiError(error.code, error.message) : connectionError();
};

export const sendJson = (method: "POST" | "PUT", body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const withQuery = (path: string, query: string) =>
  query.trim() ? `${path}?q=${encodeURIComponent(query.trim())}` : path;
