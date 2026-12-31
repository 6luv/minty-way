import { requestJson, sendJson } from "./client";

interface TransactionResult {
  status: "pending" | "confirmed" | "failed";
  tokenAddress: string | null;
}

interface Pending {
  hash: string;
  description?: string;
}

const PENDING_KEY = "pendingTransactions";
const RETRY_MS = 2000;
const MAX_TRIES = 15;

const loadPending = (): Pending[] => {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) ?? "[]");
  } catch {
    return [];
  }
};

/** 거래를 보낸 직후에 적어 둔다. 창을 닫아도 다음에 열 때 이어서 반영한다. */
export const rememberTransaction = (transaction: Pending) =>
  localStorage.setItem(
    PENDING_KEY,
    JSON.stringify([...loadPending(), transaction])
  );

export const forgetTransaction = (hash: string) =>
  localStorage.setItem(
    PENDING_KEY,
    JSON.stringify(loadPending().filter((item) => item.hash !== hash))
  );

const sync = (transaction: Pending) =>
  requestJson<TransactionResult>(
    "/api/transactions",
    sendJson("POST", transaction)
  );

/** 끝난 거래를 서버에 알린다. 서버가 보는 체인이 조금 늦을 수 있어 몇 번 더 묻는다. */
export const syncTransaction = async (transaction: Pending) => {
  for (let i = 0; i < MAX_TRIES; i++) {
    const result = await sync(transaction);
    if (result.status !== "pending") {
      forgetTransaction(transaction.hash);
      return result;
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  }
  throw new Error("잠시 뒤 새로고침하면 다시 반영합니다.");
};

/** 지난번에 반영하지 못한 거래를 한 번씩 확인한다. 하나라도 반영했으면 true. */
export const syncPending = async () => {
  let isChanged = false;
  for (const transaction of loadPending()) {
    try {
      const { status } = await sync(transaction);
      if (status === "pending") continue;
      isChanged = true;
    } catch (error) {
      // 서버가 거절한 거래는 다시 보내도 같다. 연결 문제일 때만 남겨 둔다.
      const { code } = error as { code?: string };
      if (code === "CONNECTION_FAILED" || code === "INTERNAL_ERROR" || code === "RATE_LIMITED") continue;
    }
    forgetTransaction(transaction.hash);
  }
  return isChanged;
};
