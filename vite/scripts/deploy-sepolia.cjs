// 함께 쓰는 컨트랙트를 Sepolia에 배포하고 주소를 src/chain/sepolia.json에 적는다.
const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const configPath = path.join(__dirname, "../src/chain/sepolia.json");

async function main() {
  const { chainId } = await ethers.provider.getNetwork();
  if (chainId !== 11155111n) throw new Error(`Sepolia가 아닙니다: ${chainId}`);
  if ((await ethers.getSigners()).length === 0) {
    throw new Error("먼저 npx hardhat vars set SEPOLIA_KEY 를 실행해 주세요.");
  }

  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  for (const [key, name] of [
    ["pointsManager", "PointsManager"],
    ["multisend", "TokenMultisend"],
  ]) {
    const contract = await ethers.deployContract(name);
    console.log(`${name} 보냄:`, contract.deploymentTransaction().hash);
    await contract.waitForDeployment();
    config[key] = await contract.getAddress();
    // 다음 배포가 실패해도 앞의 주소를 잃지 않게 하나씩 적는다.
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
  }
  console.log("완료:", config);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
