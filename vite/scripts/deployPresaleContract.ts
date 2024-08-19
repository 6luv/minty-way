import { ethers } from "ethers";
import process from "process";
import dotenv from "dotenv";
import presaleManagerData from "../artifacts/contracts/presale/PresaleManager.sol/PresaleManager.json" assert { type: "json" };
// import presaleData from "../artifacts/contracts/presale/Presale.sol/Presale.json";

dotenv.config();

export async function deployPresaleManager() {
  const provider = new ethers.JsonRpcProvider("https://arb1.arbitrum.io/rpc");
  const wallet = new ethers.Wallet(
    process.env.VITE_ARBITRUM_PRIVATE_KEY!,
    provider
  );

  console.log(wallet);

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
  //   }

  // async function createPresaleContract(presaleData, owner) {
  //   const presaleManagerAddress = deployPresaleManager(
  //     "0x3Af9E6986077D98d5cC492046460F8FCc629DF31"
  //   );

  //   const presaleAbi = presaleData.abi;
  //   const presaleBytecode = presaleData.bytecode;
  //   const contractFactory = new ethers.ContractFactory(
  //     presaleAbi,
  //     presaleBytecode,
  //     owner.address
  //   );

  //   console.log("Deploying Presale...");
  //   const contract = await contractFactory.deploy(presaleData.tokenAddress);
  //   await contract.deployed();
  //   console.log("Presale deployed to address: ", contract.address);
  //   return;
}

deployPresaleManager();
