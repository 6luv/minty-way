import Moralis from "moralis";

export async function startMoralis() {
  try {
    await Moralis.start({
      apiKey: import.meta.env.VITE_MORALIS_API_KEY,
    });
  } catch (error) {
    console.error(error);
  }
}

export async function getWalletTokens(address: string): Promise<INewToken[]> {
  try {
    const response = await Moralis.EvmApi.token.getWalletTokenBalances({
      chain: "0xa4b1",
      address: address,
    });

    const tokens = response.raw as INewToken[];

    tokens.forEach((token) => {
      const balance = token.balance;
      const decimal = token.decimals;
      const balanceEth = parseFloat(balance.toString()) / Math.pow(10, decimal);
      const formattedBalance = balanceEth.toFixed(2);
      token.balance = Number(formattedBalance);
    });

    return tokens as INewToken[];
  } catch (error) {
    console.error(error);
    return [];
  }
}

export async function getTokenHolders(
  address: string
): Promise<ITokenHolder[]> {
  try {
    const response = await Moralis.EvmApi.token.getTokenOwners({
      chain: "0xa4b1",
      order: "DESC",
      tokenAddress: address,
    });

    return response.raw().result as ITokenHolder[];
  } catch (error) {
    console.error(error);
    return [];
  }
}
