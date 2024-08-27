import { ethers, JsonRpcSigner } from "ethers";
import erc20Data from "../../artifacts/@openzeppelin/contracts/token/ERC20/ERC20.sol/ERC20.json" assert { type: "json" };
import ownableData from "../../artifacts/@openzeppelin/contracts/access/Ownable.sol/Ownable.json" assert { type: "json" };
import { getWallet } from "./launchpadManagerContract";
import { weiToEth } from "../utils/formatEthWei";

export async function getBalance(
  tokenAddress: string,
  signer: JsonRpcSigner | null
) {
  if (!signer) return;

  try {
    const contract = new ethers.Contract(tokenAddress, erc20Data.abi, signer);
    const balance = await contract.balanceOf(signer.address);
    const balanceToEth = ethers.formatEther(balance.toString());
    console.log("balanceOf : ", balanceToEth);
    return balanceToEth;
  } catch (error) {
    console.error(error);
  }
}

export async function getTotalSupply(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<number> {
  if (!signer) throw "";

  try {
    const contract = new ethers.Contract(tokenAddress, erc20Data.abi, signer);
    const totalSupply = await contract.totalSupply();
    const totalSupplyToEth = weiToEth(totalSupply.toString());
    console.log("totalSupply", totalSupply);
    console.log("totalSupplyToEth", totalSupplyToEth);
    return totalSupplyToEth;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getOwner(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<string> {
  if (!signer) throw "";

  try {
    const contract = new ethers.Contract(tokenAddress, ownableData.abi, signer);
    const owner = await contract.owner();
    console.log("owner : ", owner);
    return owner;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function transferETH(
  signer: JsonRpcSigner | null,
  templateIndex: number
) {
  if (!signer) return;

  try {
    const wallet = await getWallet();

    let amount;
    if (templateIndex == 0) {
      amount = BigInt("200000000000000");
    } else if (templateIndex == 1) {
      amount = BigInt("2000000000000000");
    } else {
      amount = BigInt("100000000000000000");
    }

    const tx = await signer.sendTransaction({
      to: wallet.address,
      value: amount,
      gasLimit: 30000,
    });

    await tx.wait();

    console.log(tx);
  } catch (error) {
    console.error(error);
    throw error;
  }
}
