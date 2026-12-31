/** @type import('hardhat/config').HardhatUserConfig */

require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config(); // 환경 변수 로드

module.exports = {
  solidity: "0.8.24",
  // vite/artifacts에는 예전 결과가 커밋되어 있어, 무시되는 cache 안에 저장
  paths: { artifacts: "./cache/artifacts" },
};
