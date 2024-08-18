interface Window {
  ethereum: any;
}

interface INewToken {
  image: string;
  name: string;
  symbol: string;
}

interface IPermissions {
  mint: boolean;
  freeze: boolean;
  owner: boolean;
}

interface IToken {
  tokenName: string;
  contractAddress: string;
  permissions: IPermissions;
  imageUrl: string;
  link: string;
}

interface ITemplate {
  image: string;
  template: string;
  price: string;
  properties: {
    key: string;
    description: string;
  };
}

interface IMyToken {
  balance: string;
  decimals: number;
  logo: string;
  name: string;
  percentage_relative_to_total_supply: number;
  possible_spam: boolean;
  symbol: string;
  thumbnail: string;
  token_address: string;
  total_supply: string;
  total_supply_formatted: string;
  verified_contract: boolean;
}

interface IProjectInfo {
  network: string;
  totalSupply: string;
  hardCap: string;
  platformRaise: string;
  projectValuation: string;
  initialMarketCap: string;
}

interface ITicketInfo {
  launchPrice: string;
  totalAmount: string;
  totalIssued: string;
  totalWinningTickets: string;
  redemptionAmount: string;
  totalParticipants: number;
}

interface IPresale {
  name: string;
  description: string;
  image: string | ArrayBuffer | null | undefined;
  subscriptionStartTime: string;
  snapshotStartTime: string;
  snapshotEndTime: string;
  lotteryStartTime: string;
  lotteryEndTime: string;
  redemptionTime: string;
  projectInfo: IProjectInfo;
  ticketInfo: ITicketInfo;
}
