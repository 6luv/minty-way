import { useCallback, useEffect, useState } from "react";
import { ApiError, requestJson } from "../api/client";
import { List, WalletToken } from "../api/types";
import { useRefresh } from "./useRefresh";
import { useWallet } from "./useWallet";

interface Result<T> {
  path: string;
  version: number;
  data?: T;
  error?: ApiError;
}

/** 데이터를 불러온다. `path`는 `/api` 뒤의 주소이며, 없으면 요청하지 않는다. */
export const useApi = <T>(path: string | null) => {
  const { version } = useRefresh();
  const [result, setResult] = useState<Result<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return;

    const controller = new AbortController();
    const load = async () => {
      let next: Result<T>;
      try {
        const init = { signal: controller.signal };
        next = { path, version, data: await requestJson<T>(`/api${path}`, init) };
      } catch (error) {
        next = { path, version, error: error as ApiError };
      }
      if (controller.signal.aborted) return;

      // 거래 뒤에 다시 읽지 못했다면 보고 있던 내용을 유지한다.
      setResult((prev) =>
        next.error && prev?.path === path && prev.data
          ? { ...prev, version }
          : next
      );
    };
    load();

    return () => controller.abort();
  }, [path, version, attempt]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt((count) => count + 1);
  }, []);

  // 주소가 바뀌면 이전 결과를 보여주지 않는다.
  const current = result?.path === path ? result : null;
  return {
    data: current?.data,
    error: current?.error,
    retry,
    /** 거래한 결과를 다시 읽는 중인지 */
    isRefreshing: !!current && current.version !== version,
  };
};

/** 연결한 지갑의 보유 토큰 */
export const useWalletTokens = () => {
  const { wallet } = useWallet();
  return useApi<List<WalletToken>>(
    wallet && `/wallets/${wallet.address}/tokens`
  );
};
