// 화면과 API가 함께 쓰는 ABI와 배포 코드를 src/chain에 만든다.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

const contracts = {
  meme: "MintyWay_MintMeme",
  basic: "MintyWay_MintBasic",
  pro: "MintyWay_MintPro",
  launchpad: "Launchpad",
  multisend: "TokenMultisend",
};

async function main() {
  await hre.run("compile");
  for (const [file, name] of Object.entries(contracts)) {
    const { abi, bytecode } = await hre.artifacts.readArtifact(name);
    const target = path.join(__dirname, "../src/chain", `${file}.json`);
    fs.writeFileSync(target, JSON.stringify({ abi, bytecode }) + "\n");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
