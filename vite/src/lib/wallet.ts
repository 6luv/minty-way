export type WalletKind = "sample" | "own";

export type Wallet = { kind: WalletKind; address: string };

export type OwnWalletFailure = "no-provider" | "rejected" | "unknown";

export const SAMPLE_WALLET_ADDRESS =
  "0xde300000000000000000000000000000000000ff";

const WALLET_KIND_KEY = "walletKind";
const USER_REJECTED_CODE = 4001;

export const sampleWallet: Wallet = {
  kind: "sample",
  address: SAMPLE_WALLET_ADDRESS,
};

export const isWalletAddress = (text: string) =>
  /^0x[0-9a-fA-F]{40}$/.test(text);

export class OwnWalletError extends Error {
  constructor(readonly reason: OwnWalletFailure) {
    super(reason);
    this.name = "OwnWalletError";
  }
}

// 방문자가 본인 지갑을 고른 경우에만 호출한다. 지갑의 주소 연결 창이 뜬다.
export const requestOwnAddress = async (): Promise<string> => {
  if (!window.ethereum) throw new OwnWalletError("no-provider");

  let accounts: string[];
  try {
    accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
  } catch (error) {
    const code = (error as { code?: number } | null)?.code;
    throw new OwnWalletError(
      code === USER_REJECTED_CODE ? "rejected" : "unknown"
    );
  }

  if (!accounts[0]) throw new OwnWalletError("rejected");
  return accounts[0].toLowerCase();
};

// 새로고침 후 이미 허용된 주소만 확인한다. 지갑 창은 뜨지 않는다.
export const getConnectedOwnAddress = async (): Promise<string | null> => {
  if (!window.ethereum) return null;

  try {
    const accounts = await window.ethereum.request({ method: "eth_accounts" });
    return accounts[0]?.toLowerCase() ?? null;
  } catch {
    return null;
  }
};

export const loadWalletKind = (): WalletKind | null => {
  const kind = localStorage.getItem(WALLET_KIND_KEY);
  return kind === "sample" || kind === "own" ? kind : null;
};

export const saveWalletKind = (kind: WalletKind | null) => {
  if (kind) localStorage.setItem(WALLET_KIND_KEY, kind);
  else localStorage.removeItem(WALLET_KIND_KEY);
};
