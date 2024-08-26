import { ethers } from "ethers";
import erc20Data from "../lib/erc20Abi.json";

export async function getBalance(tokenAddress: string) {
  if (!window.ethereum) {
    console.error("Please install MetaMask");
    return;
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  try {
    const contract = new ethers.Contract(tokenAddress, erc20Data, signer);
    const balance = await contract.balanceOf(signer.address);
    const balanceToEth = ethers.formatEther(balance.toString());
    console.log("balanceOf : ", balanceToEth);
    return balanceToEth;
  } catch (error) {
    console.error(error);
  }
}
