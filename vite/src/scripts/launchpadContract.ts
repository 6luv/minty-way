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

async function getLaunchpadContract(tokenAddress: string) {
  const wallet = await getWallet();

  const launchpadManagerContract = await getLaunchpadManagerContract();
  const launchpadAddress = await launchpadManagerContract.getLaunchpad(
    tokenAddress
  );

  const launchpadContract = new ethers.Contract(
    launchpadAddress,
    launchpadData.abi,
    wallet
  );

  return launchpadContract;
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

    return launchpadContract.target;
  } catch (error) {
    console.error(error);
  }
}

export async function subscription(
  sender: string,
  tokenAddress: string,
  point: number
) {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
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
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    const subscriber = await launchpadContract.getSubscribers();
    return Number(subscriber);
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function isSubscriber(
  tokenAddress: string,
  sender: string
): Promise<boolean> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    const isSubscribe = await launchpadContract.subscribers(sender);
    return isSubscribe;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function buyTicket(
  tokenAddress: string,
  sender: string,
  ticketPrice: number,
  ticketAmount: number
) {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);

    const price = ethers.parseUnits(ticketPrice.toString(), "ether");
    const amount = BigInt(parseInt(ticketAmount.toString(), 10));
    const totalPriceInEther = (price * amount).toString();

    await launchpadContract.buyTicket(sender, price, ticketAmount, {
      value: totalPriceInEther,
    });
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getTicketAmount(
  tokenAddress: string,
  sender: string
): Promise<number> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    const ticketAmount = await launchpadContract.getTicketAmount(sender);
    return ticketAmount;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getBuyer(tokenAddress: string): Promise<string[]> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    const buyer = await launchpadContract.getBuyer();
    const buyerAddresses: string[] = Array.from(buyer);
    return buyerAddresses;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

const formatAddress = (address: string) => {
  try {
    return ethers.getAddress(address.toLowerCase());
  } catch (error) {
    console.error("Invalid address:", address, error);
    return null;
  }
};

function formatLotteryWinnerArray(winners: ILotteryWinner[]) {
  return winners
    .map((winner) => ({
      buyer: formatAddress(winner.buyer),
      wins: winner.wins,
    }))
    .filter((winner) => winner.buyer !== null);
}

function formatLotteryNonWinnerArray(nonWinners: ILotteryNonWinner[]) {
  return nonWinners
    .map((nonWinner) => ({
      buyer: formatAddress(nonWinner.buyer),
      nonWins: nonWinner.nonWins,
    }))
    .filter((nonWinner) => nonWinner.buyer !== null);
}

export async function setLotteryResult(
  tokenAddress: string,
  winners: ILotteryWinner[],
  nonWinners: ILotteryNonWinner[]
) {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    const formattedWinners = formatLotteryWinnerArray(winners);
    const formattedNonWinners = formatLotteryNonWinnerArray(nonWinners);

    const tx = await launchpadContract.setLotteryResult(
      formattedWinners,
      formattedNonWinners
    );
    const receipt = await tx.wait();

    if (receipt.status === 1) {
      console.log("Transaction confirmed", receipt);
    } else {
      console.error("Transaction failed", receipt);
    }
  } catch (error) {
    console.error(error);
  }
}

export async function getIsExcuted(tokenAddress: string): Promise<boolean> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    return await launchpadContract.getIsExcuted();
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getIsWinner(
  tokenAddress: string,
  sender: string
): Promise<boolean> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    return await launchpadContract.isWinner(sender);
  } catch (error) {
    console.log(error);
    throw error;
  }
}

export async function getIsNonWinner(
  tokenAddress: string,
  sender: string
): Promise<boolean> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    return await launchpadContract.isNonWinner(sender);
  } catch (error) {
    console.log(error);
    throw error;
  }
}

export async function claim(tokenAddress: string, sender: string) {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress);
    console.log(sender);
    await launchpadContract.claim(sender, { gasLimit: 55000 });
  } catch (error) {
    console.error(error);
  }
}
