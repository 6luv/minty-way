import { ethers } from "ethers";
import presaleData from "../../artifacts/contracts/presale/Presale.sol/Presale.json" assert { type: "json" };

export async function deployPresale(presaleInfo: ILaunchpad) {
  const provider = new ethers.JsonRpcProvider("https://arb1.arbitrum.io/rpc");
  const wallet = new ethers.Wallet(
    import.meta.env.VITE_ARBITRUM_PRIVATE_KEY,
    provider
  );

  const tokenAddress = presaleInfo.tokenAddress;

  const presaleAbi = presaleData.abi;
  const presaleBytecode = presaleData.bytecode;
  const contractFactory = new ethers.ContractFactory(
    presaleAbi,
    presaleBytecode,
    wallet
  );

  console.log("Deploying Presale...");
  const contract = await contractFactory.deploy(tokenAddress);

  console.log(contract);
  console.log("Presale deployed to address: ", contract.target);
  return contract.target;
}
