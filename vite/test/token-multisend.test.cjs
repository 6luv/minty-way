const { expect } = require("chai");
const { ethers } = require("hardhat");
const { deploy } = require("./helpers.cjs");

describe("TokenMultisend", () => {
  let owner, alice, bob, thief, token, multisend;

  beforeEach(async () => {
    [owner, alice, bob, thief] = await ethers.getSigners();
    const points = await deploy("PointsManager");
    token = await deploy("MintyWay_MintMeme", "Test", "TST", 100n, points);
    multisend = await deploy("TokenMultisend");
  });

  it("승인한 만큼 여러 주소로 보낸다", async () => {
    await token.approve(multisend, 50n);
    await multisend.send(token, [alice, bob], [30n, 20n]);
    expect(await token.balanceOf(alice)).to.equal(30n);
    expect(await token.balanceOf(bob)).to.equal(20n);
    expect(await token.balanceOf(owner)).to.equal(50n);
  });

  it("잔액이나 승인이 부족하면 아무에게도 보내지 않는다", async () => {
    await token.approve(multisend, 200n);
    await expect(multisend.send(token, [alice, bob], [60n, 60n])).to.be.reverted;
    await token.approve(multisend, 40n);
    await expect(multisend.send(token, [alice, bob], [30n, 20n])).to.be.reverted;
    expect(await token.balanceOf(alice)).to.equal(0n);
  });

  it("다른 사람이 승인한 토큰은 보낼 수 없다", async () => {
    await token.approve(multisend, 100n);
    await expect(multisend.connect(thief).send(token, [thief], [100n])).to.be.reverted;
    expect(await token.balanceOf(owner)).to.equal(100n);
  });

  it("개수가 다르거나 0개, 100개를 넘으면 거절한다", async () => {
    await expect(multisend.send(token, [alice], [])).to.be.revertedWith("주소와 수량의 개수가 다릅니다.");
    const message = "주소는 1개부터 100개까지 보낼 수 있습니다.";
    await expect(multisend.send(token, [], [])).to.be.revertedWith(message);
    await expect(
      multisend.send(token, Array(101).fill(alice), Array(101).fill(0n))
    ).to.be.revertedWith(message);
  });
});
