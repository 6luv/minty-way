import { ethers } from "ethers";
import erc20Data from "../../artifacts/@openzeppelin/contracts/token/ERC20/ERC20.sol/ERC20.json" assert { type: "json" };
import ownableData from "../../artifacts/@openzeppelin/contracts/access/Ownable.sol/Ownable.json" assert { type: "json" };

export async function getBalance(tokenAddress: string) {
  if (!window.ethereum) {
    console.error("Please install MetaMask");
    return;
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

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

export async function getTotalSupply(tokenAddress: string): Promise<string> {
  if (!window.ethereum) {
    console.error("Please install MetaMask");
    return "";
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  try {
    const contract = new ethers.Contract(tokenAddress, erc20Data.abi, signer);
    const totalSupply = await contract.totalSupply();
    const totalSupplyToEth = ethers.formatEther(totalSupply.toString());
    return totalSupplyToEth;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getOwner(tokenAddress: string): Promise<string> {
  if (!window.ethereum) {
    console.error("Please install MetaMask");
    return "";
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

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
