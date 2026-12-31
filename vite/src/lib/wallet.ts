import { connectSepolia } from "./sepolia";

export interface Wallet {
  /** 소문자로 맞춘 주소 */
  address: string;
}

export type WalletFailure = "no-provider" | "rejected" | "unknown";

const CONNECTED_KEY = "walletConnected";
const USER_REJECTED_CODE = 4001;

export const isWalletAddress = (text: string) =>
  /^0x[0-9a-fA-F]{40}$/.test(text);

export class WalletError extends Error {
  constructor(readonly reason: WalletFailure) {
    super(reason);
    this.name = "WalletError";
  }
}

/** 지갑의 주소 연결 창을 띄우고 네트워크를 Sepolia로 바꾼다. */
export const requestWallet = async (): Promise<Wallet> => {
  if (!window.ethereum) throw new WalletError("no-provider");

  try {
    return { address: (await connectSepolia(window.ethereum)).toLowerCase() };
  } catch (error) {
    const code = (error as { code?: number } | null)?.code;
    throw new WalletError(code === USER_REJECTED_CODE ? "rejected" : "unknown");
  }
};

/** 새로고침 후 이미 허용된 주소만 확인한다. 지갑 창은 뜨지 않는다. */
export const restoreWallet = async (): Promise<Wallet | null> => {
  if (!window.ethereum || !localStorage.getItem(CONNECTED_KEY)) return null;

  try {
    const [address] = await window.ethereum.request<string[]>({
      method: "eth_accounts",
    });
    return address ? { address: address.toLowerCase() } : null;
  } catch {
    return null;
  }
};

export const rememberWallet = (isConnected: boolean) => {
  if (isConnected) localStorage.setItem(CONNECTED_KEY, "true");
  else localStorage.removeItem(CONNECTED_KEY);
};
