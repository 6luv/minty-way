/** 응답 형식은 `/api/docs`의 문서와 같다. 수량과 금액은 최소 단위의 정수 문자열이다. */

export interface Schedule {
  subscriptionStartAt: string;
  subscriptionEndAt: string;
  ticketStartAt: string;
  ticketEndAt: string;
  lotteryStartAt: string;
  lotteryEndAt: string;
  redemptionAt: string;
}

export type SocialLinkType =
  | "website"
  | "whitepaper"
  | "github"
  | "x"
  | "telegram"
  | "discord";

export interface SocialLink {
  type: SocialLinkType;
  url: string;
}

export interface LaunchpadSummary {
  tokenAddress: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  schedule: Schedule;
}

export interface Participation {
  subscribed: boolean;
  ticketCount: number;
  ticketLimit: number;
}

export interface LaunchpadDetail extends LaunchpadSummary {
  description: string;
  ownerAddress: string;
  decimals: number;
  totalSupply: string;
  tokenPool: string;
  targetAmountWei: string;
  winningTickets: number;
  ticketPriceWei: string;
  tokenPriceWei: string;
  subscriberCount: number;
  socialLinks: SocialLink[];
  /** 체험 공간에서 조회할 때만 있다. */
  participation?: Participation;
}

export interface TokenPermissions {
  mintable: boolean;
  burnable: boolean;
  freezable: boolean;
  blacklistable: boolean;
  recoverable: boolean;
  ownerChangeable: boolean;
}

export interface TokenSummary {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  decimals: number;
  totalSupply: string;
  kind: "meme" | "basic" | "pro";
  ownerAddress: string;
  permissions: TokenPermissions;
}

export interface TokenHolder {
  address: string;
  balance: string;
  percentage: number;
}

export interface TokenDetail extends TokenSummary {
  holders: TokenHolder[];
  socialLinks: SocialLink[];
  hasLaunchpad: boolean;
}

export interface WalletToken extends TokenSummary {
  balance: string;
}

export interface Workspace {
  points: number;
  expiresAt: string;
}

export interface List<T> {
  items: T[];
}
