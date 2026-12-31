const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { deploy } = require("./helpers.cjs");

const PRICE = ethers.parseEther("1");
const POOL = 1000n;
const HOUR = 3600;
const NOT_NOW = "진행 기간이 아닙니다.";

// 당첨 티켓 4장, 장당 1 ETH, 장당 토큰 250개
async function setup() {
  const [admin, seller, platform, alice, bob, outsider] = await ethers.getSigners();
  const points = await deploy("PointsManager");
  const token = await deploy("MintyWay_MintBasic", "Token", "TKN", POOL, points);

  const start = (await time.latest()) + HOUR;
  const at = {
    subscriptionStart: start,
    subscriptionEnd: start + HOUR,
    ticketStart: start + 2 * HOUR,
    ticketEnd: start + 3 * HOUR,
    lotteryStart: start + 4 * HOUR,
    lotteryEnd: start + 5 * HOUR,
    redemptionAt: start + 6 * HOUR,
  };
  const args = [token, seller, platform, PRICE, 4, POOL, at];
  const launchpad = await deploy("Launchpad", ...args);
  await token.transfer(launchpad, POOL);
  return { admin, seller, platform, alice, bob, outsider, token, launchpad, at, args };
}

// alice 3장, bob 3장 구매
async function sold() {
  const ctx = await setup();
  const { launchpad, alice, bob, at } = ctx;
  await time.increaseTo(at.subscriptionStart);
  await launchpad.connect(alice).subscription();
  await launchpad.connect(bob).subscription();
  await time.increaseTo(at.ticketStart);
  await launchpad.connect(alice).buyTicket(3, { value: PRICE * 3n });
  await launchpad.connect(bob).buyTicket(3, { value: PRICE * 3n });
  return ctx;
}

// alice 3장, bob 1장 당첨. bob은 2장 환불 대상
async function drawn() {
  const ctx = await sold();
  await time.increaseTo(ctx.at.lotteryStart);
  await ctx.launchpad.setLotteryResult([
    { buyer: ctx.alice, wins: 3 },
    { buyer: ctx.bob, wins: 1 },
  ]);
  return ctx;
}

async function redeemable() {
  const ctx = await drawn();
  await time.increaseTo(ctx.at.redemptionAt);
  return ctx;
}

// 4장이 당첨인데 alice가 3장만 구매
async function undersold() {
  const ctx = await setup();
  await time.increaseTo(ctx.at.subscriptionStart);
  await ctx.launchpad.connect(ctx.alice).subscription();
  await time.increaseTo(ctx.at.ticketStart);
  await ctx.launchpad.connect(ctx.alice).buyTicket(3, { value: PRICE * 3n });
  return ctx;
}

describe("Launchpad", () => {
  describe("2-1 권한과 금액", () => {
    it("외부인은 판매금을 분배할 수 없다", async () => {
      const { launchpad, outsider } = await loadFixture(redeemable);
      await expect(launchpad.connect(outsider).redemption()).to.be.revertedWith("권한이 없습니다.");
    });

    it("외부인은 추첨 결과를 넣을 수 없다", async () => {
      const { launchpad, outsider, at } = await loadFixture(sold);
      await time.increaseTo(at.lotteryStart);
      await expect(
        launchpad.connect(outsider).setLotteryResult([{ buyer: outsider, wins: 4 }]),
      ).to.be.revertedWith("Owner가 아닙니다.");
    });

    it("정해진 가격과 다른 금액으로는 티켓을 살 수 없다", async () => {
      const { launchpad, alice } = await loadFixture(sold);
      const buy = (count, value) => launchpad.connect(alice).buyTicket(count, { value });
      await expect(buy(1, 0)).to.be.revertedWith("금액이 맞지 않습니다.");
      await expect(buy(1, PRICE - 1n)).to.be.revertedWith("금액이 맞지 않습니다.");
      await expect(buy(1, PRICE + 1n)).to.be.revertedWith("금액이 맞지 않습니다.");
      await expect(buy(0, 0)).to.be.revertedWith("티켓 수가 잘못되었습니다.");
    });

    it("구독하지 않으면 티켓을 살 수 없다", async () => {
      const { launchpad, outsider } = await loadFixture(sold);
      await expect(launchpad.connect(outsider).buyTicket(1, { value: PRICE })).to.be.revertedWith(
        "구독 대상자가 아닙니다.",
      );
    });

    it("산 티켓보다 많거나 전체 수가 맞지 않는 추첨 결과는 거부한다", async () => {
      const { launchpad, alice, bob, outsider, at } = await loadFixture(sold);
      await time.increaseTo(at.lotteryStart);
      const wrong = "당첨 티켓 수가 잘못되었습니다.";
      await expect(launchpad.setLotteryResult([{ buyer: alice, wins: 4 }])).to.be.revertedWith(wrong);
      await expect(launchpad.setLotteryResult([{ buyer: outsider, wins: 1 }])).to.be.revertedWith(wrong);
      await expect(
        launchpad.setLotteryResult([{ buyer: alice, wins: 2 }, { buyer: alice, wins: 2 }]),
      ).to.be.revertedWith("당첨자가 중복되었습니다.");
      for (const wins of [0, 2]) {
        const result = [{ buyer: alice, wins: 3 }];
        if (wins) result.push({ buyer: bob, wins });
        await expect(launchpad.setLotteryResult(result)).to.be.revertedWith("전체 당첨 티켓 수가 맞지 않습니다.");
      }
    });

    it("추첨 결과는 한 번만 넣을 수 있다", async () => {
      const { launchpad, bob } = await loadFixture(drawn);
      await expect(launchpad.setLotteryResult([{ buyer: bob, wins: 2 }])).to.be.revertedWith("이미 실행되었습니다.");
    });

    it("판매할 토큰이 들어오지 않았으면 추첨 결과를 넣을 수 없다", async () => {
      const { args, alice } = await loadFixture(setup);
      const empty = await deploy("Launchpad", ...args);
      const at = args[6];
      await time.increaseTo(at.subscriptionStart);
      await empty.connect(alice).subscription();
      await time.increaseTo(at.ticketStart);
      await empty.connect(alice).buyTicket(4, { value: PRICE * 4n });
      await time.increaseTo(at.lotteryStart);
      await expect(empty.setLotteryResult([{ buyer: alice, wins: 4 }])).to.be.revertedWith("판매할 토큰이 부족합니다.");
    });

    it("정상 진행하면 모두 정확한 몫을 받고 ETH와 토큰이 남지 않는다", async () => {
      const { launchpad, token, seller, platform, alice, bob } = await loadFixture(redeemable);
      expect(await launchpad.nonWinners(bob)).to.equal(2);

      await expect(launchpad.redemption()).to.changeEtherBalances(
        [platform, seller],
        [ethers.parseEther("0.32"), ethers.parseEther("3.68")],
      );
      await expect(launchpad.connect(bob).launchpadRefundETH()).to.changeEtherBalance(bob, PRICE * 2n);
      await launchpad.connect(alice).launchpadClaimToken();
      await launchpad.connect(bob).launchpadClaimToken();

      expect(await token.balanceOf(alice)).to.equal(750);
      expect(await token.balanceOf(bob)).to.equal(250);
      expect(await token.balanceOf(launchpad)).to.equal(0);
      expect(await ethers.provider.getBalance(launchpad)).to.equal(0);
    });

    it("수령, 환불, 분배는 한 번만 된다", async () => {
      const { launchpad, seller, alice, bob } = await loadFixture(redeemable);
      await launchpad.connect(seller).redemption();
      await expect(launchpad.redemption()).to.be.revertedWith("이미 분배되었습니다.");
      await launchpad.connect(bob).launchpadClaimToken();
      await expect(launchpad.connect(bob).launchpadClaimToken()).to.be.revertedWith("당첨되지 않았습니다.");
      await launchpad.connect(bob).launchpadRefundETH();
      await expect(launchpad.connect(bob).launchpadRefundETH()).to.be.revertedWith("환불받을 수 없습니다.");
      await expect(launchpad.connect(alice).launchpadRefundETH()).to.be.revertedWith("환불받을 수 없습니다.");
    });

    it("환불 도중 다시 환불을 호출해도 한 번만 받는다", async () => {
      const { launchpad, alice, at } = await loadFixture(setup);
      const attacker = await deploy("ReentrantBuyer", launchpad);
      await time.increaseTo(at.subscriptionStart);
      await launchpad.connect(alice).subscription();
      await attacker.subscribe();
      await time.increaseTo(at.ticketStart);
      await launchpad.connect(alice).buyTicket(4, { value: PRICE * 4n });
      await attacker.buy(1, { value: PRICE });
      await time.increaseTo(at.lotteryStart);
      await launchpad.setLotteryResult([{ buyer: alice, wins: 4 }]);
      await time.increaseTo(at.redemptionAt);

      await expect(attacker.refund()).to.changeEtherBalance(attacker, PRICE);
      expect(await attacker.reentered()).to.equal(false);
      expect(await ethers.provider.getBalance(launchpad)).to.equal(PRICE * 4n);
    });
  });

  describe("2-2 진행 기간", () => {
    it("구독은 구독 기간에만 된다", async () => {
      const { launchpad, alice, bob, at } = await loadFixture(setup);
      await time.setNextBlockTimestamp(at.subscriptionStart - 1);
      await expect(launchpad.connect(alice).subscription()).to.be.revertedWith(NOT_NOW);
      await time.setNextBlockTimestamp(at.subscriptionStart);
      await launchpad.connect(alice).subscription();
      expect(await launchpad.isSubscribe(alice)).to.equal(true);
      await time.setNextBlockTimestamp(at.subscriptionEnd);
      await expect(launchpad.connect(bob).subscription()).to.be.revertedWith(NOT_NOW);
    });

    it("티켓 구매는 구매 기간에만 된다", async () => {
      const { launchpad, alice, at } = await loadFixture(setup);
      await time.increaseTo(at.subscriptionStart);
      await launchpad.connect(alice).subscription();
      const buy = () => launchpad.connect(alice).buyTicket(1, { value: PRICE });
      await expect(buy()).to.be.revertedWith(NOT_NOW);
      await time.setNextBlockTimestamp(at.ticketStart);
      await buy();
      await time.setNextBlockTimestamp(at.ticketEnd);
      await expect(buy()).to.be.revertedWith(NOT_NOW);
    });

    it("추첨 결과는 추첨 기간에만 넣을 수 있다", async () => {
      const { launchpad, alice, bob, at } = await loadFixture(sold);
      const draw = () => launchpad.setLotteryResult([{ buyer: alice, wins: 3 }, { buyer: bob, wins: 1 }]);
      await expect(draw()).to.be.revertedWith(NOT_NOW);
      await time.increaseTo(at.lotteryEnd);
      await expect(draw()).to.be.revertedWith(NOT_NOW);
    });

    it("분배 시각 전에는 분배, 토큰 수령, 환불을 할 수 없다", async () => {
      const { launchpad, alice, bob } = await loadFixture(drawn);
      await expect(launchpad.redemption()).to.be.revertedWith(NOT_NOW);
      await expect(launchpad.connect(alice).launchpadClaimToken()).to.be.revertedWith(NOT_NOW);
      await expect(launchpad.connect(bob).launchpadRefundETH()).to.be.revertedWith(NOT_NOW);
    });

    it("순서가 뒤바뀐 일정이나 나누어떨어지지 않는 판매 수량으로는 배포할 수 없다", async () => {
      const { args, at } = await loadFixture(setup);
      const withLast = (schedule) => [...args.slice(0, 6), schedule];
      await expect(deploy("Launchpad", ...withLast({ ...at, ticketStart: at.ticketEnd }))).to.be.revertedWith(
        "일정이 잘못되었습니다.",
      );
      const uneven = [...args];
      uneven[5] = POOL + 1n;
      await expect(deploy("Launchpad", ...uneven)).to.be.revertedWith(
        "판매 수량이 당첨 티켓 수로 나누어떨어지지 않습니다.",
      );
    });
  });

  describe("판매 취소", () => {
    it("목표만큼 팔리지 않으면 구매자는 전액을, 판매자는 토큰을 돌려받는다", async () => {
      const { launchpad, token, alice, seller, at } = await loadFixture(undersold);
      await expect(launchpad.connect(alice).launchpadRefundETH()).to.be.revertedWith(NOT_NOW);
      await time.increaseTo(at.lotteryStart);
      await expect(launchpad.setLotteryResult([{ buyer: alice, wins: 3 }])).to.be.revertedWith("판매가 취소되었습니다.");

      await expect(launchpad.connect(alice).launchpadRefundETH()).to.changeEtherBalance(alice, PRICE * 3n);
      await launchpad.connect(seller).returnTokens();
      expect(await token.balanceOf(seller)).to.equal(POOL);
      expect(await ethers.provider.getBalance(launchpad)).to.equal(0);
      await time.increaseTo(at.redemptionAt);
      await expect(launchpad.redemption()).to.be.revertedWith("추첨이 끝나지 않았습니다.");
    });

    it("관리자가 추첨 결과를 넣지 않으면 모두 환불받는다", async () => {
      const { launchpad, alice, bob, at } = await loadFixture(sold);
      await time.increaseTo(at.lotteryStart);
      await expect(launchpad.connect(alice).launchpadRefundETH()).to.be.revertedWith(NOT_NOW);
      await time.increaseTo(at.lotteryEnd);
      await expect(launchpad.connect(alice).launchpadRefundETH()).to.changeEtherBalance(alice, PRICE * 3n);
      await expect(launchpad.connect(bob).launchpadRefundETH()).to.changeEtherBalance(bob, PRICE * 3n);
    });

    it("진행 중이거나 성공한 판매의 토큰은 꺼낼 수 없다", async () => {
      const { launchpad, seller, outsider, at } = await loadFixture(sold);
      const back = (who) => launchpad.connect(who).returnTokens();
      await expect(back(outsider)).to.be.revertedWith("권한이 없습니다.");
      await expect(back(seller)).to.be.revertedWith("판매가 취소되지 않았습니다.");
      const success = await loadFixture(redeemable);
      await time.increaseTo(at.redemptionAt + HOUR);
      await expect(success.launchpad.connect(success.seller).returnTokens()).to.be.revertedWith(
        "판매가 취소되지 않았습니다.",
      );
    });
  });
});
