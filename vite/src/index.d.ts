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
