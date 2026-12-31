const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { deploy } = require("./helpers.cjs");

const PRO = "MintyWay_MintPro";
const BASIC = "MintyWay_MintBasic";
const ADMIN_ROLE = ethers.ZeroHash;
const role = (name) => ethers.id(`${name}_ROLE`);

async function setup() {
  const [owner, alice, bob, outsider] = await ethers.getSigners();
  const points = await deploy("PointsManager");
  const tokens = {};
  for (const name of [PRO, BASIC, "MintyWay_MintMeme"]) {
    tokens[name] = await deploy(name, "Token", "TKN", 1000, points);
    await tokens[name].transfer(alice, 100);
  }
  return { owner, alice, bob, outsider, tokens, pro: tokens[PRO], meme: tokens.MintyWay_MintMeme };
}

describe("2-5 동결과 블랙리스트", () => {
  it("동결된 계정의 토큰은 전송과 위임 전송 모두 거부된다", async () => {
    const { pro, alice, bob } = await loadFixture(setup);
    await pro.connect(alice).approve(bob, 100);
    await pro.freezeAccount(alice);
    await expect(pro.connect(alice).transfer(bob, 1)).to.be.revertedWith("Sender account is frozen");
    await expect(pro.connect(bob).transferFrom(alice, bob, 1)).to.be.revertedWith("Sender account is frozen");
  });

  it("블랙리스트 계정은 보내기, 받기, 위임 전송이 모두 거부된다", async () => {
    const { pro, owner, alice, bob, outsider } = await loadFixture(setup);
    await pro.connect(alice).approve(bob, 100);
    await pro.approve(alice, 100);
    await pro.addToBlacklist(alice);
    await expect(pro.connect(bob).transferFrom(alice, bob, 1)).to.be.revertedWith("Sender account is blacklisted");
    await expect(pro.transfer(alice, 1)).to.be.revertedWith("Recipient account is blacklisted");
    await expect(pro.mint(alice, 1)).to.be.revertedWith("Recipient account is blacklisted");
    await expect(pro.connect(alice).transferFrom(owner, outsider, 1)).to.be.revertedWith(
      "Spender account is blacklisted",
    );
  });

  it("관리자는 동결되거나 블랙리스트에 오른 계정에서 복구하고 소각할 수 있다", async () => {
    const { pro, owner, alice, bob } = await loadFixture(setup);
    await pro.freezeAccount(alice);
    await pro.addToBlacklist(alice);
    await pro.recover(alice, bob, 60);
    await pro.burn(alice, 40);
    expect(await pro.balanceOf(bob)).to.equal(60);
    expect(await pro.balanceOf(alice)).to.equal(0);
    await expect(pro.recover(ethers.ZeroAddress, owner, 1)).to.be.revertedWith("Invalid address");
    await expect(pro.recover(owner, ethers.ZeroAddress, 1)).to.be.revertedWith("Invalid address");
    await expect(pro.connect(alice).recover(bob, alice, 1)).to.be.revertedWithCustomError(
      pro,
      "AccessControlUnauthorizedAccount",
    );
  });

  it("동결을 풀면 다시 보낼 수 있고, 제한 없는 계정은 위임 전송도 된다", async () => {
    const { pro, alice, bob } = await loadFixture(setup);
    await pro.freezeAccount(alice);
    await pro.unfreezeAccount(alice);
    await pro.connect(alice).transfer(bob, 40);
    await pro.connect(alice).approve(bob, 60);
    await pro.connect(bob).transferFrom(alice, bob, 60);
    expect(await pro.balanceOf(bob)).to.equal(100);
  });
});

describe("2-6 기능 없애기", () => {
  const features = [
    [PRO, "Minter", "MINTER", "isMintable"],
    [PRO, "Burner", "BURNER", "isBurnable"],
    [PRO, "Freezer", "FREEZER", "isFreezable"],
    [PRO, "BlacklistManager", "BLACKLIST_MANAGER", "isBlacklistable"],
    [PRO, "Recoverer", "RECOVER", "isRecoverable"],
    [BASIC, "Minter", "MINTER", "isMintable"],
    [BASIC, "Burner", "BURNER", "isBurnable"],
  ];
  for (const [name, fn, roleName, flag] of features) {
    it(`${name}: revoke${fn} 뒤에는 상태가 바뀌고 다시 부여할 수 없다`, async () => {
      const { tokens, owner, alice } = await loadFixture(setup);
      const token = tokens[name];
      await token[`add${fn}`](alice);
      await token[`revoke${fn}`]();
      expect(await token[flag]()).to.equal(false);
      expect(await token.getRoleMemberCount(role(roleName))).to.equal(0);
      await expect(token[`add${fn}`](owner)).to.be.revertedWith("Role is disabled");
      await expect(token.grantRole(role(roleName), owner)).to.be.revertedWith("Role is disabled");
      await expect(token[`revoke${fn}`]()).to.be.revertedWith("Role is disabled");
    });
  }

  it("없앤 뒤에는 발행할 수 없고 다른 기능은 그대로 된다", async () => {
    const { pro, owner } = await loadFixture(setup);
    await pro.mint(owner, 1);
    await pro.revokeMinter();
    await expect(pro.mint(owner, 1)).to.be.revertedWithCustomError(pro, "AccessControlUnauthorizedAccount");
    await pro.burn(owner, 1);
    expect(await pro.totalSupply()).to.equal(1000);
  });

  it("묶인 계정이 남아 있으면 동결과 블랙리스트 기능을 없앨 수 없다", async () => {
    const { pro, alice } = await loadFixture(setup);
    await pro.freezeAccount(alice);
    await pro.addToBlacklist(alice);
    await expect(pro.revokeFreezer()).to.be.revertedWith("Frozen accounts remain");
    await expect(pro.revokeBlacklistManager()).to.be.revertedWith("Blacklisted accounts remain");
    await pro.unfreezeAccount(alice);
    await pro.removeFromBlacklist(alice);
    await pro.revokeFreezer();
    await pro.revokeBlacklistManager();
  });
});

describe("2-7 소유권", () => {
  for (const name of [PRO, BASIC]) {
    it(`${name}: 소유권을 넘기면 권한이 함께 옮겨가고 이전 소유자는 아무것도 할 수 없다`, async () => {
      const { tokens, owner, alice, outsider } = await loadFixture(setup);
      const token = tokens[name];
      await token.transferOwnership(alice);

      const denied = (call) => expect(call).to.be.revertedWithCustomError(token, "AccessControlUnauthorizedAccount");
      await denied(token.grantRole(role("MINTER"), outsider));
      await denied(token.mint(owner, 1));
      await denied(token.burn(alice, 1));
      expect(await token.hasRole(ADMIN_ROLE, owner)).to.equal(false);

      expect(await token.owner()).to.equal(alice.address);
      await token.connect(alice).mint(alice, 5);
      await token.connect(alice).addMinter(outsider);
      await token.connect(outsider).mint(outsider, 5);
      expect(await token.totalSupply()).to.equal(1010);
    });

    it(`${name}: 관리자 권한은 소유자가 아닌 계정에 줄 수 없다`, async () => {
      const { tokens, outsider } = await loadFixture(setup);
      await expect(tokens[name].grantRole(ADMIN_ROLE, outsider)).to.be.revertedWith("Admin must be the owner");
    });

    for (const fn of ["renounceOwnership", "revokeOwnership"]) {
      it(`${name}: ${fn} 뒤에는 이전 소유자의 권한이 모두 사라진다`, async () => {
        const { tokens, owner } = await loadFixture(setup);
        const token = tokens[name];
        await token[fn]();
        expect(await token.owner()).to.equal(ethers.ZeroAddress);
        expect(await token.isOwnerChangeable()).to.equal(false);
        expect(await token.getRoleMemberCount(ADMIN_ROLE)).to.equal(0);
        await expect(token.mint(owner, 1)).to.be.revertedWithCustomError(token, "AccessControlUnauthorizedAccount");
      });
    }

    it(`${name}: 외부인과 0 주소로는 소유권을 옮길 수 없고, 자신에게 넘겨도 권한이 유지된다`, async () => {
      const { tokens, owner, outsider } = await loadFixture(setup);
      const token = tokens[name];
      await expect(token.connect(outsider).transferOwnership(outsider)).to.be.revertedWithCustomError(
        token,
        "OwnableUnauthorizedAccount",
      );
      await expect(token.transferOwnership(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        token,
        "OwnableInvalidOwner",
      );
      await token.transferOwnership(owner);
      await token.mint(owner, 1);
      await token.addMinter(outsider);
    });
  }

  it("Pro: 없앤 기능이 있어도 소유권을 넘길 수 있고 새 소유자도 되살릴 수 없다", async () => {
    const { pro, alice } = await loadFixture(setup);
    await pro.revokeMinter();
    await pro.transferOwnership(alice);
    await expect(pro.connect(alice).addMinter(alice)).to.be.revertedWith("Role is disabled");
    await pro.connect(alice).freezeAccount(alice);
  });

  it("Pro: 풀어줄 사람 없이 묶인 계정이 남으면 소유권을 포기할 수 없다", async () => {
    const { pro, alice, bob } = await loadFixture(setup);
    await pro.freezeAccount(alice);
    await expect(pro.renounceOwnership()).to.be.revertedWith("Frozen accounts remain");
    await pro.addFreezer(bob);
    await pro.renounceOwnership();
    await pro.connect(bob).unfreezeAccount(alice);
  });

  it("Meme: 소유권을 넘길 수 없고 변경 가능 상태로 바뀌지도 않는다", async () => {
    const { meme, owner, alice } = await loadFixture(setup);
    await expect(meme.transferOwnership(alice)).to.be.revertedWith("this contract is not Owner Changeable");
    expect(await meme.isOwnerChangeable()).to.equal(false);
    expect(await meme.owner()).to.equal(owner.address);
  });
});

describe("Meme 고정된 공급량", () => {
  it("총 공급량이 고정되어 추가 발행은 이유와 함께 거부된다", async () => {
    const { meme, alice } = await loadFixture(setup);
    await expect(meme.mint(alice, 1)).to.be.revertedWith("Already minted");
    expect(await meme.totalSupply()).to.equal(1000);
  });

  it("소각할 수 없는 토큰이라 소유자도 토큰을 소각할 수 없다", async () => {
    const { meme, owner, alice } = await loadFixture(setup);
    expect(await meme.isBurnable()).to.equal(false);
    await expect(meme.burn(alice, 100)).to.be.revertedWith("Burning is disabled");
    await expect(meme.burn(owner, 1)).to.be.revertedWith("Burning is disabled");
    expect(await meme.balanceOf(alice)).to.equal(100);
    expect(await meme.totalSupply()).to.equal(1000);
  });
});
