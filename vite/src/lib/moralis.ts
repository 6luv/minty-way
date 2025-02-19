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

    const tokens = response.raw.map((token) => ({
      balance: Number(token.balance), // 숫자로 변환
      decimals: token.decimals,
      logo: token.logo || "",
      name: token.name,
      percentage_relative_to_total_supply: 0, // 기본값 설정
      possible_spam: token.possible_spam ?? false,
      symbol: token.symbol,
      thumbnail: token.thumbnail || "",
      token_address: token.token_address,
      total_supply: 0, // 기본값 설정
      total_supply_formatted: "", // 기본값 설정
      verified_contract: token.verified_contract ?? false,
    })) as INewToken[];

    // const tokens = response.raw as INewToken[];
    console.log(response.raw);

    tokens.forEach((token) => {
      const balance = Number(token.balance);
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

    console.log(response.raw());

    // const holders: ITokenHolder[] = response.raw.result.map((holder) => ({
    //   balance: Number(holder.balance ?? "0"), // 숫자로 변환
    //   balance_formatted: Number(holder.balance_formatted ?? "0"), // 숫자로 변환
    //   is_contract: holder.is_contract ?? false, // undefined 방지
    //   owner_address: holder.owner_address,
    //   owner_address_label: holder.owner_address_label || null, // 기본값 설정
    //   usd_value: holder.usd_value ? Number(holder.usd_value) : null, // 숫자로 변환
    //   percentage_relative_to_total_supply: Number(
    //     holder.percentage_relative_to_total_supply ?? "0"
    //   ), // 숫자로 변환
    // }));

    return response.raw().result as ITokenHolder[];
    // return holders;
  } catch (error) {
    console.error(error);
    return [];
  }
}
