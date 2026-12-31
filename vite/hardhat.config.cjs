/** @type import('hardhat/config').HardhatUserConfig */

require("@nomicfoundation/hardhat-toolbox");
const { vars } = require("hardhat/config");

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
  // vite/artifacts에는 예전 결과가 커밋되어 있어, 무시되는 cache 안에 저장
  paths: { artifacts: "./cache/artifacts" },
  networks: {
    sepolia: {
      url: "https://ethereum-sepolia-rpc.publicnode.com",
      chainId: 11155111,
      // npx hardhat vars set SEPOLIA_KEY 로 저장한다. 저장소에는 남지 않는다.
      accounts: vars.has("SEPOLIA_KEY") ? [vars.get("SEPOLIA_KEY")] : [],
    },
  },
};
