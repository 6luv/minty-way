import { ethers } from "ethers";

export async function ethToWei(eth: number) {
  const wei = ethers.parseUnits(eth.toString(), 18);
  return wei.toString();
}

export function weiToEth(wei: number) {
  return Number(ethers.formatUnits(wei, 18));
}
