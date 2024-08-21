import { ethers } from "ethers";
import launchpadData from "../../artifacts/contracts/launchpad/Launchpad.sol/Launchpad.json" assert { type: "json" };
import launchpadManagerData from "../../artifacts/contracts/launchpad/LaunchpadManager.sol/LaunchpadManager.json" assert { type: "json" };
import { launchpadManagerContractAddress } from "../lib/launchpadManagerContractAddress";

async function getWallet() {
  const provider = new ethers.JsonRpcProvider("https://arb1.arbitrum.io/rpc");
  const wallet = new ethers.Wallet(
    import.meta.env.VITE_ARBITRUM_PRIVATE_KEY,
    provider
  );

  return wallet;
}

async function getLaunchpadManagerContract() {
  const wallet = await getWallet();

  const launchpadManagerContract = new ethers.Contract(
    launchpadManagerContractAddress,
    launchpadManagerData.abi,
    wallet
  );

  return launchpadManagerContract;
}

export async function deployLaunchpadContract(launchpad: ILaunchpad) {
  const wallet = await getWallet();

  const tokenAddress = launchpad.tokenAddress;
  const launchpadAbi = launchpadData.abi;
  const launchpadBytecode = launchpadData.bytecode;
  const contractFactory = new ethers.ContractFactory(
    launchpadAbi,
    launchpadBytecode,
    wallet
  );

  console.log("Deploying Launchpad...");
  const launchpadContract = await contractFactory.deploy(tokenAddress);

  console.log(launchpadContract);
  await launchpadContract.waitForDeployment();
  console.log("Launchpad deployed to address: ", launchpadContract.target);

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const tx = await launchpadManagerContract.addLaunchpad(
      tokenAddress,
      launchpadContract.target
    );
    await tx.wait();
    console.log("Launchpad added to manager.");
  } catch (error) {
    console.error("Failed to add launchpad to manager:", error);
  }
  return launchpadContract.target;
}

export async function subscription(
  sender: string,
  tokenAddress: string,
  point: number
) {
  const wallet = await getWallet();

  console.log(wallet);

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();

    console.log(launchpadManagerContract);
    const launchpadAddress = await launchpadManagerContract.getLaunchpad(
      tokenAddress
    );
    console.log("getLaunchpad : ", launchpadAddress);

    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    console.log("launch!!!!!!!!!!!!!!!!!!!!!!!!", launchpadContract);

    const tx = await launchpadContract.subscription(sender, point);
    await tx.wait();
    console.log("subscription : ", tx);
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getSubscriber(tokenAddress: string): Promise<number> {
  const wallet = await getWallet();

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const launchpadAddress = await launchpadManagerContract.getLaunchpad(
      tokenAddress
    );
    // await launchpadAddress.waitForDeployment();
    console.log("getLaunchpad : ", launchpadAddress);

    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    console.log("contract@!!!!!!!!!", launchpadContract);

    const subscriber = await launchpadContract.getSubscribers();
    // await subscriber.waitForDeployment();
    console.log("subscriber : ", Number(subscriber));
    return Number(subscriber);
  } catch (error) {
    console.error(error);
  }

  return 0;
}
