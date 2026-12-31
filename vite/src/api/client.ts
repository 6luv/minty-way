import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const connectionError = () =>
  new ApiError("CONNECTION_FAILED", "데이터를 불러오지 못했습니다.");

const getJson = async <T>(path: string, signal: AbortSignal): Promise<T> => {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(path, { signal });
    body = await response.json();
  } catch {
    throw connectionError();
  }

  if (response.ok) return body as T;

  const error = (body as { error?: { code: string; message: string } }).error;
  throw error ? new ApiError(error.code, error.message) : connectionError();
};

export const withQuery = (path: string, query: string) =>
  query.trim() ? `${path}?q=${encodeURIComponent(query.trim())}` : path;

interface Result<T> {
  path: string;
  data?: T;
  error?: ApiError;
}

/** 주소의 데이터를 불러온다. `path`가 없으면 요청하지 않는다. */
export const useApi = <T>(path: string | null) => {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;

    const controller = new AbortController();
    getJson<T>(path, controller.signal)
      .then((data) => ({ path, data }))
      .catch((error: ApiError) => ({ path, error }))
      .then((next) => {
        if (!controller.signal.aborted) setResult(next);
      });

    return () => controller.abort();
  }, [path, attempt]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt((count) => count + 1);
  }, []);

  // 주소가 바뀐 직후에는 이전 결과를 보여주지 않는다.
  const current = result?.path === path ? result : null;
  return { data: current?.data, error: current?.error, retry };
};
