import { ethers, JsonRpcSigner } from "ethers";
import memeData from "../../artifacts/contracts/permissions/memePlan.sol/MintyWay_MintMeme.json";
import basicData from "../../artifacts/contracts/permissions/basicPlan.sol/MintyWay_MintBasic.json";
import proData from "../../artifacts/contracts/permissions/proPlan.sol/MintyWay_MintPro.json";
import { pointManagerContractAddress } from "../lib/pointManagerContractAddress";
import { transferETH } from "./erc20Contract";

function getData(templateIndex: number) {
  if (templateIndex == 0) {
    return memeData;
  } else if (templateIndex == 1) {
    return basicData;
  } else {
    return proData;
  }
}

export async function getCreateTokenContract(
  signer: JsonRpcSigner | null,
  newToken: ICreateToken,
  templateIndex: number
): Promise<{ newTokenAddress: string; permissions: IPermissions }> {
  if (!window.ethereum) {
    console.error("Please install MetaMask");
    return {
      newTokenAddress: "",
      permissions: {
        isMintable: false,
        isBurnable: false,
        isFreezable: false,
        isBlacklistable: false,
        isRecoverable: false,
        isOwnerChangeable: false,
      },
    };
  }

  await transferETH(signer, templateIndex);

  const data = getData(templateIndex);
  const dataAbi = data.abi;
  const dataBytecode = data.bytecode;
  const contractFactory = new ethers.ContractFactory(
    dataAbi,
    dataBytecode,
    signer
  );

  try {
    const initialSupplyEther = ethers.parseUnits(
      newToken.initialSupply.toString(),
      "ether"
    );

    const tokenContract = await contractFactory.deploy(
      newToken.name,
      newToken.symbol,
      initialSupplyEther,
      pointManagerContractAddress
    );
    await tokenContract.waitForDeployment();

    const newTokenAddress = tokenContract.target.toString();
    const permissions = await getPermission(newTokenAddress, templateIndex);
    return { newTokenAddress, permissions };
  } catch (error) {
    console.error(error);
    return {
      newTokenAddress: "",
      permissions: {
        isMintable: false,
        isBurnable: false,
        isFreezable: false,
        isBlacklistable: false,
        isRecoverable: false,
        isOwnerChangeable: false,
      },
    };
  }
}

export async function getPermission(
  tokenAddress: string,
  templateIndex: number
): Promise<IPermissions> {
  if (!window.ethereum) {
    console.error("Please install MetaMask");
    return {
      isMintable: false,
      isBurnable: false,
      isFreezable: false,
      isBlacklistable: false,
      isRecoverable: false,
      isOwnerChangeable: false,
    };
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  const data = getData(templateIndex);
  const contract = new ethers.Contract(tokenAddress, data.abi, signer);

  try {
    const isMintable = await contract.isMintable();
    const isBurnable = await contract.isBurnable();
    const isFreezable = await contract.isFreezable();
    const isBlacklistable = await contract.isBlacklistable();
    const isRecoverable = await contract.isRecoverable();
    const isOwnerChangeable = await contract.isOwnerChangeable();

    return {
      isMintable,
      isBurnable,
      isFreezable,
      isBlacklistable,
      isRecoverable,
      isOwnerChangeable,
    };
  } catch (error) {
    console.error(error);
    throw error;
  }
}
