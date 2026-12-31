const { ethers } = require("hardhat");

async function deploy(name, ...args) {
  const factory = await ethers.getContractFactory(name);
  return factory.deploy(...args);
}

module.exports = { deploy };
