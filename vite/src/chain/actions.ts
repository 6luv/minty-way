import { Interface } from "ethers";
import basic from "./basic.json";
import launchpad from "./launchpad.json";
import meme from "./meme.json";
import multisend from "./multisend.json";
import pro from "./pro.json";
import config from "./sepolia.json";

/**
 * 버튼 하나로 하는 일. 연결한 지갑이 보낼 거래로 바꾼다.
 * 수량과 금액은 최소 단위의 정수 문자열이다.
 */
export type Action =
  | {
      type: "createToken";
      kind: TokenKind;
      name: string;
      symbol: string;
      totalSupply: string;
      ownerAddress?: string;
    }
  | { type: "transfer"; token: string; recipients: Recipient[] }
  | { type: "mint" | "burn"; token: string; account: string; amount: string }
  | { type: "recover"; token: string; from: string; to: string; amount: string }
  | { type: AccountAction; token: string; account: string }
  | {
      type: "grantPermission" | "revokePermission";
      token: string;
      permission: Permission;
      account: string;
    }
  | { type: "removePermission"; token: string; permission: Permission }
  | {
      type: "createLaunchpad";
      token: string;
      description: string;
      tokenPool: string;
      targetAmountWei: string;
      winningTickets: number;
      schedule: Record<(typeof scheduleKeys)[number], string>;
    }
  | { type: LaunchpadAction; launchpad: string }
  | {
      type: "buyTickets";
      launchpad: string;
      quantity: number;
      ticketPriceWei: string;
    }
  | { type: "draw"; launchpad: string };

export type TokenKind = "meme" | "basic" | "pro";
export type Recipient = { address: string; amount: string };
export type Permission = keyof typeof permissionCalls;
type AccountAction = keyof typeof accountCalls;
type LaunchpadAction = keyof typeof launchpadCalls;

export interface Step {
  /** 없으면 컨트랙트를 배포한다. */
  to?: string;
  data: string;
  value?: bigint;
}

const scheduleKeys = [
  "subscriptionStartAt",
  "subscriptionEndAt",
  "ticketStartAt",
  "ticketEndAt",
  "lotteryStartAt",
  "lotteryEndAt",
  "redemptionAt",
] as const;

const permissionCalls = {
  mintable: { grant: "addMinter", revoke: "removeMinter", remove: "revokeMinter" },
  burnable: { grant: "addBurner", revoke: "removeBurner", remove: "revokeBurner" },
  freezable: { grant: "addFreezer", revoke: "removeFreezer", remove: "revokeFreezer" },
  blacklistable: {
    grant: "addBlacklistManager",
    revoke: "removeBlacklistManager",
    remove: "revokeBlacklistManager",
  },
  recoverable: { grant: "addRecoverer", revoke: "removeRecoverer", remove: "revokeRecoverer" },
  // 소유자는 한 명이라 회수가 없다. 넘기면 바뀐다.
  ownerChangeable: { grant: "transferOwnership", revoke: "", remove: "revokeOwnership" },
};

const accountCalls = {
  freeze: "freezeAccount",
  unfreeze: "unfreezeAccount",
  blacklist: "addToBlacklist",
  unblacklist: "removeFromBlacklist",
};

const launchpadCalls = {
  subscribe: "subscription",
  claim: "launchpadClaimToken",
  refund: "launchpadRefundETH",
  redeem: "redemption",
  returnTokens: "returnTokens",
};

export const tokenCode: Record<TokenKind, string> = {
  meme: meme.bytecode,
  basic: basic.bytecode,
  pro: pro.bytecode,
};
export const launchpadCode = launchpad.bytecode;

// Pro의 ABI는 Meme과 Basic의 함수를 모두 포함한다. 생성자의 입력도 셋이 같다.
export const tokenAbi = new Interface(pro.abi);
export const launchpadAbi = new Interface(launchpad.abi);
const multisendAbi = new Interface(multisend.abi);

const deployData = (code: string, abi: Interface, args: unknown[]) =>
  code + abi.encodeDeploy(args).slice(2);

const toSeconds = (time: string) => Math.floor(Date.parse(time) / 1000);

/** 구매자 목록에서 티켓을 무작위로 뽑는다. */
export const drawWinners = (tickets: string[], winningTickets: number) => {
  const left = [...tickets];
  const wins = new Map<string, number>();
  for (let i = 0; i < winningTickets && left.length > 0; i++) {
    const buyer = left.splice(randomBelow(left.length), 1)[0]!;
    wins.set(buyer, (wins.get(buyer) ?? 0) + 1);
  }
  return [...wins];
};

const randomBelow = (max: number): number => {
  // 나머지 연산으로 앞 번호가 더 잘 뽑히지 않도록 남는 구간은 버린다.
  const limit = Math.floor(2 ** 32 / max) * max;
  const value = crypto.getRandomValues(new Uint32Array(1))[0]!;
  return value < limit ? value % max : randomBelow(max);
};

export interface ActionContext {
  /** 거래를 보내는 주소 */
  from: string;
  /** 추첨할 때만 쓰는 당첨 결과 */
  winners?: [string, number][];
  /** 함께 쓰는 컨트랙트의 주소. 테스트에서 바꿔 쓴다. */
  contracts?: typeof config;
}

/**
 * 순서대로 보낼 거래. 두 번째부터는 첫 거래에서 배포한 주소를 받아 만든다.
 */
export const toSteps = (
  action: Action,
  { from, winners = [], contracts = config }: ActionContext
): ((deployed: string) => Step)[] => {
  const call = (method: string, ...args: unknown[]) => [
    () => ({
      to: (action as { token: string }).token,
      data: tokenAbi.encodeFunctionData(method, args),
    }),
  ];

  switch (action.type) {
    case "createToken": {
      const { kind, name, symbol, totalSupply, ownerAddress } = action;
      const create = () => ({
        data: deployData(tokenCode[kind], tokenAbi, [
          name,
          symbol,
          totalSupply,
          contracts.pointsManager,
        ]),
      });
      if (!ownerAddress || ownerAddress.toLowerCase() === from.toLowerCase()) {
        return [create];
      }
      return [
        create,
        (token) => ({
          to: token,
          data: tokenAbi.encodeFunctionData("transferOwnership", [ownerAddress]),
        }),
      ];
    }
    case "transfer": {
      if (action.recipients.length === 1) {
        const { address, amount } = action.recipients[0]!;
        return call("transfer", address, amount);
      }

      const total = action.recipients.reduce(
        (sum, { amount }) => sum + BigInt(amount),
        0n
      );
      return [
        ...call("approve", contracts.multisend, total),
        () => ({
          to: contracts.multisend,
          data: multisendAbi.encodeFunctionData("send", [
            action.token,
            action.recipients.map(({ address }) => address),
            action.recipients.map(({ amount }) => amount),
          ]),
        }),
      ];
    }
    case "mint":
    case "burn":
      return call(action.type, action.account, action.amount);
    case "recover":
      return call("recover", action.from, action.to, action.amount);
    case "freeze":
    case "unfreeze":
    case "blacklist":
    case "unblacklist":
      return call(accountCalls[action.type], action.account);
    case "grantPermission":
      return call(permissionCalls[action.permission].grant, action.account);
    case "revokePermission":
      return call(permissionCalls[action.permission].revoke, action.account);
    case "removePermission":
      return call(permissionCalls[action.permission].remove);
    case "createLaunchpad": {
      const { token, tokenPool, targetAmountWei, winningTickets } = action;
      return [
        () => ({
          data: deployData(launchpadCode, launchpadAbi, [
            token,
            from,
            contracts.treasury,
            BigInt(targetAmountWei) / BigInt(winningTickets),
            winningTickets,
            tokenPool,
            scheduleKeys.map((key) => toSeconds(action.schedule[key])),
          ]),
        }),
        // 판매할 토큰을 맡긴다. 맡기지 않으면 추첨할 수 없다.
        (sale) => ({
          to: token,
          data: tokenAbi.encodeFunctionData("transfer", [sale, tokenPool]),
        }),
      ];
    }
    case "buyTickets":
      return [
        () => ({
          to: action.launchpad,
          data: launchpadAbi.encodeFunctionData("buyTicket", [action.quantity]),
          value: BigInt(action.ticketPriceWei) * BigInt(action.quantity),
        }),
      ];
    case "draw":
      return [
        () => ({
          to: action.launchpad,
          data: launchpadAbi.encodeFunctionData("setLotteryResult", [winners]),
        }),
      ];
    default:
      return [
        () => ({
          to: action.launchpad,
          data: launchpadAbi.encodeFunctionData(launchpadCalls[action.type]),
        }),
      ];
  }
};
