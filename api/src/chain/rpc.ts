interface Call {
  method: string;
  params: unknown[];
}

/** 여러 조회를 요청 한 번으로 보내고 같은 순서로 돌려준다. */
export type Rpc = (calls: Call[]) => Promise<any[]>;

export const SEPOLIA_RPC = "https://ethereum-sepolia-rpc.publicnode.com";

export const createRpc =
  (url: string): Rpc =>
  async (calls) => {
    if (calls.length === 0) return [];
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(calls.map((call, id) => ({ jsonrpc: "2.0", id, ...call }))),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`RPC 응답 ${response.status}`);

    const body: unknown = await response.json();
    if (!Array.isArray(body)) throw new Error(`RPC 오류: ${JSON.stringify(body)}`);
    const results = new Map(body.map((item) => [item.id, item]));
    return calls.map(({ method }, id) => {
      const item = results.get(id);
      if (!item || item.error) throw new Error(`${method} 실패: ${item?.error?.message ?? "응답 없음"}`);
      return item.result;
    });
  };
