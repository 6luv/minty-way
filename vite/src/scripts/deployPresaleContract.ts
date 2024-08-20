import { ethers } from "ethers";
import presaleManagerData from "../../artifacts/contracts/presale/PresaleManager.sol/PresaleManager.json" assert { type: "json" };
import presaleData from "../artifacts/contracts/presale/Presale.sol/Presale.json" assert { type: "json" };
import { presaleContractAddress } from "../lib/contractAddress";

export async function deployPresaleManager() {
  const provider = new ethers.JsonRpcProvider("https://arb1.arbitrum.io/rpc");
  const wallet = new ethers.Wallet(
    import.meta.env.VITE_ARBITRUM_PRIVATE_KEY,
    provider
  );

  const presaleManagerAbi = presaleManagerData.abi;
  const presaleManagerBytecode = presaleManagerData.bytecode;
  const contractFactory = new ethers.ContractFactory(
    presaleManagerAbi,
    presaleManagerBytecode,
    wallet
  );

  console.log("Deploying PresaleManager...");
  const contract = await contractFactory.deploy({ gasLimit: 500000 });
  console.log(contract);
  console.log("PresaleManager deployed to address:", contract.target);
  return contract.target;
}

export async function deployPresale(presaleData, owner) {
  const presaleManagerAddress = presaleContractAddress;
  const tokenAddress = presaleData.tokenAddress;

  const presaleAbi = presaleData.abi;
  const presaleBytecode = presaleData.bytecode;
  const contractFactory = new ethers.ContractFactory(
    presaleAbi,
    presaleBytecode,
    owner.address
  );

  console.log("Deploying Presale...");
  const contract = await contractFactory.deploy(presaleData.tokenAddress);
  await contract.deployed();
  console.log("Presale deployed to address: ", contract.address);
  return;
}

deployPresaleManager();
