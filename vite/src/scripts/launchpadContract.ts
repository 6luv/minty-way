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

  const launchpadContract = await contractFactory.deploy(tokenAddress);
  await launchpadContract.waitForDeployment();

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const tx = await launchpadManagerContract.addLaunchpad(
      tokenAddress,
      launchpadContract.target
    );
    await tx.wait();
  } catch (error) {
    console.error(error);
  }
  return launchpadContract.target;
}

export async function subscription(
  sender: string,
  tokenAddress: string,
  point: number
) {
  const wallet = await getWallet();

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const launchpadAddress = await launchpadManagerContract.getLaunchpad(
      tokenAddress
    );

    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    const tx = await launchpadContract.subscription(sender, point);
    await tx.wait();
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getSubscriberCount(
  tokenAddress: string
): Promise<number> {
  const wallet = await getWallet();

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const launchpadAddress = await launchpadManagerContract.getLaunchpad(
      tokenAddress
    );

    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    const subscriber = await launchpadContract.getSubscribers();
    return Number(subscriber);
  } catch (error) {
    console.error(error);
  }

  return 0;
}

export async function isSubscriber(
  tokenAddress: string,
  address: string
): Promise<boolean> {
  const wallet = await getWallet();
  let isSubscribe;

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const launchpadAddress = await launchpadManagerContract.getLaunchpad(
      tokenAddress
    );

    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    isSubscribe = await launchpadContract.subscribers(address);
    return isSubscribe;
  } catch (error) {
    console.error(error);
  }

  return isSubscribe;
}

export async function buyTicket(
  tokenAddress: string,
  ticketPrice: number,
  ticketAmount: number
) {
  const wallet = await getWallet();

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const launchpadAddress = await launchpadManagerContract.getLaunchpad(
      tokenAddress
    );
    console.log("getLaunchpad : ", launchpadAddress);

    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    const price = ethers.parseUnits(ticketPrice.toString(), "ether");
    const amount = parseInt(ticketAmount.toString(), 10);
    const totalPriceInEther = (Number(price) * amount).toString();

    await launchpadContract.buyTicket(price, ticketAmount, {
      value: totalPriceInEther,
    });
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getTicketAmount(tokenAddress: string): Promise<number> {
  const wallet = await getWallet();

  try {
    const launchpadManagerContract = await getLaunchpadManagerContract();
    const launchpadAddress = await launchpadManagerContract.getLaunchpad(
      tokenAddress
    );
    console.log("getLaunchpad : ", launchpadAddress);

    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    const ticketAmount = await launchpadContract.getTicketAmount();
    return ticketAmount;
  } catch (error) {
    console.error(error);
  }
  return 0;
}
