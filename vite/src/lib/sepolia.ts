import {
  BrowserProvider,
  Contract,
  isError,
  JsonRpcProvider,
  JsonRpcSigner,
  Network,
  TransactionResponse,
} from "ethers";
import {
  Action,
  drawWinners,
  launchpadAbi,
  Step,
  tokenAbi,
} from "../chain/actions";
import { socialLinksMessage } from "../chain/social-links";
import { SocialLink } from "../api/types";

const CHAIN_ID = 11155111n;
const CHAIN_HEX = "0xaa36a7";
const UNKNOWN_CHAIN_CODE = 4902;
const RPC_URL =
  import.meta.env.VITE_SEPOLIA_RPC_URL ??
  "https://ethereum-sepolia-rpc.publicnode.com";

export const FAUCET_URL =
  "https://cloud.google.com/application/web3/faucet/ethereum/sepolia";
const EXPLORER = "https://sepolia.etherscan.io";
export const transactionUrl = (hash: string) => `${EXPLORER}/tx/${hash}`;
export const addressUrl = (address: string) => `${EXPLORER}/address/${address}`;

/** 지갑이 없어도 읽을 수 있는 공개 주소 */
const reader = new JsonRpcProvider(RPC_URL, Network.from(CHAIN_ID), {
  staticNetwork: true,
});

type Ethereum = NonNullable<Window["ethereum"]>;

export const connectSepolia = async (ethereum: Ethereum) => {
  const [account] = await ethereum.request<string[]>({
    method: "eth_requestAccounts",
  });
  await switchToSepolia(ethereum);
  return account;
};

const switchToSepolia = async (ethereum: Ethereum) => {
  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: CHAIN_HEX }],
    });
  } catch (error) {
    if ((error as { code?: number }).code !== UNKNOWN_CHAIN_CODE) throw error;
    await ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: CHAIN_HEX,
          chainName: "Sepolia",
          nativeCurrency: { name: "Sepolia ETH", symbol: "ETH", decimals: 18 },
          rpcUrls: [RPC_URL],
          blockExplorerUrls: [EXPLORER],
        },
      ],
    });
  }
};

/** 화면에 보이는 계정과 Sepolia로만 서명한다. 둘 다 언제든 바뀔 수 있어 매번 확인한다. */
const getSigner = async (account: string) => {
  if (!window.ethereum) throw new Error("지갑 프로그램을 찾을 수 없습니다.");
  await switchToSepolia(window.ethereum);

  const provider = new BrowserProvider(window.ethereum);
  const { chainId } = await provider.getNetwork();
  if (chainId !== CHAIN_ID) {
    throw new Error("지갑의 네트워크를 Sepolia로 바꿔 주세요.");
  }
  const signer = await provider.getSigner();
  if (signer.address.toLowerCase() !== account) {
    throw new Error("지갑의 계정이 바뀌었습니다. 다시 연결해 주세요.");
  }
  return signer;
};

const RETRY_MS = 3000;
const MAX_TRIES = 6;

/** 바로 앞 거래의 결과를 아직 못 본 노드가 답할 수 있어, 이어지는 거래는 몇 번 더 묻는다. */
const estimateGas = async (
  signer: JsonRpcSigner,
  step: Step,
  isFollowUp: boolean
) => {
  for (let i = 1; ; i++) {
    try {
      // 컨트랙트가 아직 안 보이면 계산은 성공하지만 가스가 턱없이 적게 나온다.
      if (step.to && (await signer.provider.getCode(step.to)) === "0x") {
        throw new Error("컨트랙트를 찾을 수 없습니다. 잠시 후 다시 시도해 주세요.");
      }
      return await signer.estimateGas(step);
    } catch (error) {
      if (!isFollowUp || i === MAX_TRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
};

export const sendStep = async (
  account: string,
  step: Step,
  isFollowUp: boolean
): Promise<TransactionResponse> => {
  const signer = await getSigner(account);
  // 실패할 거래는 지갑을 띄우기 전에 이유와 함께 막는다.
  const estimated = await estimateGas(signer, step, isFollowUp);
  const gasLimit = (estimated * 6n) / 5n;
  // 확인한 뒤에 네트워크가 바뀌어도 지갑이 거절하도록 체인 번호를 넣는다.
  return signer.sendTransaction({ ...step, gasLimit, chainId: CHAIN_ID });
};

export const signSocialLinks = async (
  account: string,
  token: string,
  links: SocialLink[]
) => {
  const issuedAt = new Date().toISOString();
  const signer = await getSigner(account);
  const signature = await signer.signMessage(
    socialLinksMessage(token, links, issuedAt)
  );
  return { socialLinks: links, issuedAt, signature };
};

const saleAt = (address: string) => new Contract(address, launchpadAbi, reader);

/** 추첨은 거래를 만들기 전에 당첨자를 정해야 한다. 다른 동작은 준비할 것이 없다. */
export const prepareWinners = async (action: Action) => {
  if (action.type !== "draw") return [];
  const sale = saleAt(action.launchpad);
  const [tickets, winningTickets] = await Promise.all([
    sale.getBuyer() as Promise<string[]>,
    sale.winningTickets() as Promise<bigint>,
  ]);
  return drawWinners([...tickets], Number(winningTickets));
};

/** 판매 진행 상태와 이 지갑의 참여 상태. 지갑이 없으면 참여하지 않은 것으로 본다. */
export const readSale = async (
  { launchpadAddress, tokenAddress }: Record<"launchpadAddress" | "tokenAddress", string>,
  account: string | undefined
) => {
  const sale = saleAt(launchpadAddress);
  const token = new Contract(tokenAddress, tokenAbi, reader);
  const [seller, isDrawn, isRedeemed, isCancelled, deposited, mine] =
    await Promise.all([
      sale.launchpadOwner() as Promise<string>,
      sale.isLotteryExcuted() as Promise<boolean>,
      sale.isRedemptionExcuted() as Promise<boolean>,
      sale.isCancelled() as Promise<boolean>,
      token.balanceOf(launchpadAddress) as Promise<bigint>,
      account
        ? Promise.all([
            sale.isSubscribe(account) as Promise<boolean>,
            sale.getTicketAmount(account) as Promise<bigint>,
            sale.winners(account) as Promise<bigint>,
          ])
        : ([false, 0n, 0n] as const),
    ]);
  const [subscribed, tickets, wins] = mine;
  return {
    isSeller: seller.toLowerCase() === account,
    isDrawn,
    isRedeemed,
    isCancelled,
    deposited,
    subscribed,
    tickets: Number(tickets),
    wins: Number(wins),
  };
};
export type SaleState = Awaited<ReturnType<typeof readSale>>;

const contractErrors: Record<string, string> = {
  AccessControlUnauthorizedAccount: "이 작업을 할 권한이 없는 지갑입니다.",
  OwnableUnauthorizedAccount: "토큰 소유자만 할 수 있습니다.",
  ERC20InsufficientBalance: "토큰 잔액이 부족합니다.",
};

/** 방문자가 고칠 수 있는 이유로 바꾼다. */
export const explainError = (error: unknown): string => {
  if (
    isError(error, "ACTION_REJECTED") ||
    (error as { code?: number })?.code === 4001
  ) {
    return "지갑에서 취소했습니다.";
  }
  if (isError(error, "INSUFFICIENT_FUNDS")) {
    return "가스비로 쓸 테스트 ETH가 부족합니다.";
  }
  if (isError(error, "CALL_EXCEPTION")) {
    const name = error.data && tokenAbi.parseError(error.data)?.name;
    return (
      (name && contractErrors[name]) ||
      error.reason ||
      "컨트랙트가 요청을 거절했습니다."
    );
  }
  const { shortMessage, message } = error as {
    shortMessage?: string;
    message?: string;
  };
  return shortMessage ?? message ?? "잠시 후 다시 시도해 주세요.";
};
