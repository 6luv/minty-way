// import { ethers } from "hardhat";
import hardhat from "hardhat";
const { ethers } = hardhat;

import presaleData from "../artifacts/contracts/presale/Presale.sol/Presale.json" assert { type: "json" };

const presaleAbi = presaleData.abi;
const presaleBytecode = presaleData.bytecode;

const [deployer] = await ethers.getSigners();

const presaleContractFactory = new ethers.ContractFactory(
  presaleAbi,
  presaleBytecode,
  deployer
);

console.log("Deploying contract...");
const presaleContract = await presaleContractFactory.deploy();

await presaleContract.deployed();

console.log("Contract deployed to address:", presaleContract.address);
