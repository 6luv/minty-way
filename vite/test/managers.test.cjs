const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { deploy } = require("./helpers.cjs");

async function setup() {
  const [admin, outsider, user] = await ethers.getSigners();
  const manager = await deploy("LaunchpadManager");
  const points = await deploy("PointsManager");
  const token = await deploy("MintyWay_MintBasic", "Token", "TKN", 1000, points);
  return { admin, outsider, user, manager, points, token };
}

describe("2-3 LaunchpadManager", () => {
  it("외부인은 등록하거나 목록을 지울 수 없다", async () => {
    const { manager, token, user, outsider } = await loadFixture(setup);
    await manager.addLaunchpad(token, user);
    for (const call of [
      () => manager.connect(outsider).addLaunchpad(user, outsider),
      () => manager.connect(outsider).deleteLaunchpadList(),
    ]) {
      await expect(call()).to.be.revertedWithCustomError(manager, "OwnableUnauthorizedAccount");
    }
    expect(await manager.getLaunchpadList()).to.deep.equal([user.address]);
  });

  it("관리자는 등록하고 지울 수 있다", async () => {
    const { manager, token, user } = await loadFixture(setup);
    await manager.addLaunchpad(token, user);
    await expect(manager.addLaunchpad(token, user)).to.be.revertedWith("이미 런치패드가 진행 중입니다.");
    await expect(manager.addLaunchpad(user, ethers.ZeroAddress)).to.be.revertedWith("주소가 잘못되었습니다.");
    await manager.deleteLaunchpadList();
    expect(await manager.getLaunchpadList()).to.deep.equal([]);
    expect(await manager.getLaunchpad(token)).to.equal(ethers.ZeroAddress);
  });
});

describe("2-4 PointsManager", () => {
  it("외부인은 포인트를 바꾸거나 자신을 허가할 수 없다", async () => {
    const { points, user, outsider } = await loadFixture(setup);
    await points.addPoints(user, 10);
    await expect(points.connect(outsider).addPoints(outsider, 9999)).to.be.revertedWith("Not authorized");
    await expect(points.connect(outsider).deductPoints(user, 10)).to.be.revertedWith("Not authorized");
    await expect(points.connect(outsider).setAuthorized(outsider, true)).to.be.revertedWithCustomError(
      points,
      "OwnableUnauthorizedAccount",
    );
    expect(await points.getPoints(user)).to.equal(10);
  });

  it("허가된 토큰의 활동에는 포인트가 쌓이고, 허가를 취소하면 멈춘다", async () => {
    const { points, token, admin } = await loadFixture(setup);
    await points.setAuthorized(token, true);
    await token.mint(admin, 1);
    expect(await points.getPoints(admin)).to.equal(20);
    await points.setAuthorized(token, false);
    await token.mint(admin, 1);
    expect(await points.getPoints(admin)).to.equal(20);
  });

  it("허가되지 않은 토큰도 동작하고, 쌓지 못한 포인트를 이벤트로 남긴다", async () => {
    const { points, token, admin } = await loadFixture(setup);
    await expect(token.mint(admin, 1)).to.emit(token, "PointsNotAdded").withArgs(admin.address, 20);
    expect(await token.totalSupply()).to.equal(1001);
    expect(await points.getPoints(admin)).to.equal(0);
  });

  it("코드가 없는 주소는 허가할 수 없다", async () => {
    const { points, outsider } = await loadFixture(setup);
    await expect(points.setAuthorized(outsider, true)).to.be.revertedWith("Not a contract");
  });
});
