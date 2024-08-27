import { ethers, JsonRpcSigner } from "ethers";
import launchpadData from "../../artifacts/contracts/launchpad/Launchpad.sol/Launchpad.json" assert { type: "json" };
import erc20Data from "../../artifacts/@openzeppelin/contracts/token/ERC20/ERC20.sol/ERC20.json" assert { type: "json" };
import {
  getWallet,
  getLaunchpadManagerContract,
  getLaunchpad,
} from "../scripts/launchpadManagerContract";
import { ethToWei } from "../utils/formatEthWei";
import pointData from "../../artifacts/contracts/points/pointsManager.sol/PointsManager.json";
import { pointManagerContractAddress } from "../lib/contractAddresses";

async function getLaunchpadContract(
  tokenAddress: string,
  signer: JsonRpcSigner | null
) {
  const launchpadManagerContract = await getLaunchpadManagerContract();
  const launchpadAddress = await launchpadManagerContract.getLaunchpad(
    tokenAddress
  );

  const launchpadContract = new ethers.Contract(
    launchpadAddress,
    launchpadData.abi,
    signer
  );

  return launchpadContract;
}

export async function deployLaunchpadContract(
  signer: JsonRpcSigner | null,
  launchpad: ILaunchpad,
  amount: number
) {
  if (!signer) return;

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

  console.log("launchpadAddress : ", launchpadContract.target);
  try {
    const launchpadAmount = BigInt("1000000000000");

    // const launchpadAmount = BigInt("100000000000000000");
    const transferTx = await signer.sendTransaction({
      to: launchpadContract.target.toString(),
      value: launchpadAmount,
      gasLimit: 55000,
    });
    await transferTx.wait();

    const pointContract = new ethers.Contract(
      pointManagerContractAddress,
      pointData.abi,
      wallet
    );

    await pointContract.addPoints(signer, 500);

    await depositToken(
      signer,
      tokenAddress,
      launchpadContract.target.toString(),
      amount
    );

    const launchpadManagerContract = await getLaunchpadManagerContract();
    const tx = await launchpadManagerContract.addLaunchpad(
      tokenAddress,
      launchpadContract.target
    );
    await tx.wait();

    return launchpadContract.target;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function depositToken(
  signer: JsonRpcSigner | null,
  tokenAddress: string,
  spender: string,
  amount: number
) {
  try {
    if (!signer) return;

    console.log("contract signer : ", signer);

    const tokenContract = new ethers.Contract(
      tokenAddress,
      erc20Data.abi,
      signer
    );

    const tx = await tokenContract.approve(
      spender,
      ethers.parseUnits(amount.toString(), 18)
    );
    await tx.wait();

    const decimals = await tokenContract.decimals();
    const transferAmount = ethers.parseUnits(amount.toString(), decimals);

    const transferTx = await tokenContract.transfer(spender, transferAmount);
    await transferTx.wait();
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function subscription(
  signer: JsonRpcSigner | null,
  tokenAddress: string
) {
  try {
    if (!signer) return;

    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const tx = await launchpadContract.subscription(signer.address);
    await tx.wait();
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getSubscriberCount(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<number> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const subscriber = await launchpadContract.getSubscribers();
    return Number(subscriber);
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function isSubscribe(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<boolean> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const isSubscribe = await launchpadContract.subscribers(signer);
    return isSubscribe;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function buyTicket(
  tokenAddress: string,
  signer: JsonRpcSigner | null,
  ticketPrice: number,
  ticketAmount: number
) {
  try {
    if (!signer) return;
    console.log("buyTicket signer : ", signer);

    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);

    const price = ethers.parseUnits(ticketPrice.toString(), "ether");
    const amount = BigInt(parseInt(ticketAmount.toString(), 10));
    const totalPriceInEther = (price * amount).toString();
    console.log("price : ", price);
    console.log("amount : ", amount);
    console.log("totalPriceInEther : ", totalPriceInEther);

    await launchpadContract.buyTicket(signer.address, price, ticketAmount, {
      value: totalPriceInEther,
    });
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getTicketAmount(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<number> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const ticketAmount = await launchpadContract.getTicketAmount(signer);
    return ticketAmount;
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getBuyer(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<string[]> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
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
    if (!window.ethereum) {
      console.error("Please install MetaMask");
      return;
    }

    console.log("setLotteryResult");

    const wallet = await getWallet();
    const launchpadAddress = await getLaunchpad(tokenAddress);
    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    const formattedWinners = formatLotteryWinnerArray(winners);
    const formattedNonWinners = formatLotteryNonWinnerArray(nonWinners);

    const tx = await launchpadContract.setLotteryResult(
      formattedWinners,
      formattedNonWinners
    );
    await tx.wait();
  } catch (error) {
    console.error(error);
  }
}

export async function getIsExcuted(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<boolean> {
  try {
    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    return await launchpadContract.getIsExcuted();
  } catch (error) {
    console.error(error);
    throw error;
  }
}

export async function getIsWinner(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<boolean> {
  try {
    if (!signer) throw "";

    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    return await launchpadContract.isWinner(signer.address);
  } catch (error) {
    console.log(error);
    throw error;
  }
}

export async function getIsNonWinner(
  tokenAddress: string,
  signer: JsonRpcSigner | null
): Promise<boolean> {
  try {
    if (!signer) throw "";
    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    return await launchpadContract.isNonWinner(signer.address);
  } catch (error) {
    console.log(error);
    throw error;
  }
}

export async function claim(
  tokenAddress: string,
  signer: JsonRpcSigner | null,
  claimTokenAmount: number
) {
  try {
    if (!signer) return;

    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const winnerTicket = await launchpadContract.winners(signer.address);
    const claimToWei = await ethToWei(claimTokenAmount * Number(winnerTicket));

    const claimTx = await launchpadContract.launchpadClaimToken(
      signer.address,
      claimToWei,
      {
        gasLimit: 100000,
      }
    );

    await claimTx.wait();

    await launchpadContract.launchpadClaimToken(signer.address, {
      gasLimit: 55000,
    });
  } catch (error) {
    console.error(error);
  }
}

export async function refund(
  tokenAddress: string,
  signer: JsonRpcSigner | null,
  ticketPrice: number
) {
  try {
    if (!signer) return;

    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const price = ethers.parseUnits(ticketPrice.toString(), "ether");
    const amount = await launchpadContract.nonWinners(signer.address);
    const refundAmount = price * amount;

    console.log("refund sender : ", signer.address);

    await launchpadContract.launchpadRefundETH(
      signer.address,
      refundAmount.toString(),
      {
        gasLimit: 550000,
      }
    );
  } catch (error) {
    console.error(error);
  }
}

export async function redemption(
  tokenAddress: string,
  launchpadOwner: string,
  targetAmount: number
) {
  try {
    const wallet = await getWallet();
    const launchpadAddress = await getLaunchpad(tokenAddress);
    const launchpadContract = new ethers.Contract(
      launchpadAddress,
      launchpadData.abi,
      wallet
    );

    await launchpadContract.redemption(
      targetAmount,
      launchpadOwner,
      wallet.address
    );
  } catch (error) {
    console.error(error);
  }
}

export async function getWinnerTicket(
  tokenAddress: string,
  signer: JsonRpcSigner | null
) {
  try {
    if (!signer) return;

    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const winnerTicket = await launchpadContract.winners(signer.address);
    return winnerTicket;
  } catch (error) {
    console.error(error);
  }
}

export async function getIsRedemptionExcuted(
  tokenAddress: string,
  signer: JsonRpcSigner | null
) {
  try {
    if (!signer) return;

    const launchpadContract = await getLaunchpadContract(tokenAddress, signer);
    const isRedemptionExcuted = await launchpadContract.isRedemptionExcuted();
    return isRedemptionExcuted;
  } catch (error) {
    console.error(error);
  }
}
