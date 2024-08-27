import { ethers, JsonRpcSigner } from "ethers";
import pointData from "../../artifacts/contracts/points/pointsManager.sol/PointsManager.json";
import { pointManagerContractAddress } from "../lib/contractAddresses";

export async function addPoints(signer: JsonRpcSigner | null, amount: number) {
  if (!signer) return;

  try {
    const pointContract = new ethers.Contract(
      pointManagerContractAddress,
      pointData.abi,
      signer
    );

    await pointContract.addPoints(signer.address, amount);
  } catch (error) {
    console.error(error);
  }
}

export async function deductPoints(
  signer: JsonRpcSigner | null,
  amount: number
) {
  if (!signer) return;

  try {
    const pointContract = new ethers.Contract(
      pointManagerContractAddress,
      pointData.abi,
      signer
    );

    await pointContract.deductPoints(signer.address, amount);
  } catch (error) {
    console.error(error);
  }
}

export async function getPoints(signer: JsonRpcSigner | null): Promise<number> {
  if (!signer) return 0;

  try {
    const pointContract = new ethers.Contract(
      pointManagerContractAddress,
      pointData.abi,
      signer
    );

    const point = await pointContract.getPoints(signer.address);
    return Number(point);
  } catch (error) {
    console.error(error);
    throw error;
  }
}
