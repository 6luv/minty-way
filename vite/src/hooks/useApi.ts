import { useCallback, useEffect, useState } from "react";
import { ApiError, requestJson } from "../api/client";
import { List, WalletToken } from "../api/types";
import { SAMPLE_WALLET_ADDRESS } from "../lib/wallet";
import { useWorkspace } from "./useWorkspace";

interface Result<T> {
  key: string;
  version: number;
  data?: T;
  error?: ApiError;
}

/**
 * 데이터를 불러온다. 샘플 지갑이면 체험 공간을, 아니면 공용 샘플을 읽는다.
 * `path`는 `/api` 또는 `/api/workspace` 뒤의 주소이며, 없으면 요청하지 않는다.
 */
export const useApi = <T>(path: string | null) => {
  const { isSample, status, epoch, version, renew } = useWorkspace();
  const [result, setResult] = useState<Result<T> | null>(null);
  const [attempt, setAttempt] = useState(0);

  const isWaiting = isSample && status === "loading";
  const base = isSample && status === "ready" ? "/api/workspace" : "/api";
  const url = path && !isWaiting ? base + path : null;
  // 주소나 체험 공간이 바뀌면 이전 결과를 보여주지 않는다.
  const key = `${isSample ? epoch : "public"} ${path}`;

  useEffect(() => {
    if (!url) return;

    const controller = new AbortController();
    const load = async () => {
      let next: Result<T>;
      try {
        const init = { signal: controller.signal };
        next = { key, version, data: await requestJson<T>(url, init) };
      } catch (error) {
        next = { key, version, error: error as ApiError };
      }
      if (controller.signal.aborted) return;

      if (next.error?.code === "WORKSPACE_REQUIRED") {
        await renew().catch(() => {});
        if (controller.signal.aborted) return;
      }

      // 실행 뒤에 다시 읽지 못했다면 보고 있던 내용을 유지한다.
      setResult((prev) =>
        next.error && prev?.key === key && prev.data
          ? { ...prev, version }
          : next
      );
    };
    load();

    return () => controller.abort();
  }, [url, key, version, attempt, renew]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt((count) => count + 1);
  }, []);

  const current = result?.key === key ? result : null;
  return {
    data: current?.data,
    error: current?.error,
    retry,
    /** 실행한 결과를 다시 읽는 중인지 */
    isRefreshing: !!current && current.version !== version,
  };
};

/** 샘플 지갑의 보유 토큰. 본인 지갑의 주소는 서버로 보내지 않는다. */
export const useWalletTokens = () => {
  const { isSample, status } = useWorkspace();
  const path =
    status === "ready"
      ? "/wallet-tokens"
      : `/wallets/${SAMPLE_WALLET_ADDRESS}/tokens`;
  return useApi<List<WalletToken>>(isSample ? path : null);
};
