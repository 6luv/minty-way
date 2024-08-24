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

export async function getWalletTokens(address: string): Promise<IMyToken[]> {
  try {
    const response = await Moralis.EvmApi.token.getWalletTokenBalances({
      chain: "0xa4b1",
      address: address,
    });

    console.log(response.raw);
    return response.raw as IMyToken[];
  } catch (error) {
    console.error(error);
    return [];
  }
}
