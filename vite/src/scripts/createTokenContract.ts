import { ethers } from "ethers";
import proData from "../../artifacts/contracts/permissions/Permissions.sol/MintyWay_MintPro.json" assert { type: "json" };

export async function getCreateTokenContract3(newToken: INewToken) {
  if (!window.ethereum) {
    console.error("Please install MetaMask");
    return;
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  const proAbi = proData.abi;
  const proBytecode = proData.bytecode;
  const contractFactory = new ethers.ContractFactory(
    proAbi,
    proBytecode,
    signer
  );

  try {
    const initialSupplyEther = ethers.parseUnits(
      newToken.initialSupply.toString(),
      "ether"
    );

    const proTokenContract = await contractFactory.deploy(
      newToken.name,
      newToken.symbol,
      initialSupplyEther
    );
    await proTokenContract.waitForDeployment();
    return proTokenContract.target.toString();
  } catch (error) {
    console.error(error);
  }
}
