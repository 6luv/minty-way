import { formatUnits } from "ethers";

export function weiToEth(wei: number) {
  return Number(formatUnits(wei, 18));
}
