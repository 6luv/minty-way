import { inArray } from "drizzle-orm";
import type { DemoPhase } from "../demo-schedule";
import { launchpads, socialLinks, tokenHolders, tokens, type Db } from "./schema";

const UNIT = 10n ** 18n;
const ETHER = 10n ** 18n;

/** 샘플임을 알아보기 쉬운 가상 주소 */
const sampleAddress = (suffix: string) => `0xde30${suffix.padStart(36, "0")}`;
const SAMPLE_WALLET = sampleAddress("ff");
const OTHER_OWNER = sampleAddress("b1");

const permissions = {
  meme: {},
  basic: { isMintable: true, isBurnable: true, isOwnerChangeable: true },
  pro: {
    isMintable: true,
    isBurnable: true,
    isFreezable: true,
    isBlacklistable: true,
    isRecoverable: true,
    isOwnerChangeable: true,
  },
};

interface Sample {
  id: string;
  slug: string;
  name: string;
  symbol: string;
  kind: keyof typeof permissions;
  owner: string;
  /** 발행량(개) */
  supply: bigint;
  /** 보유 비율(%). 합은 100이다. */
  holders: [address: string, percent: bigint][];
  links: (typeof socialLinks.$inferInsert)["type"][];
  launchpad?: {
    description: string;
    phase: DemoPhase;
    pool: bigint;
    targetWei: bigint;
    tickets: number;
    subscribers: number;
  };
}

const others = (...percents: bigint[]): Sample["holders"] =>
  percents.map((percent, i) => [sampleAddress(`a${i + 1}`), percent]);

const samples: Sample[] = [
  {
    id: "1",
    slug: "mint-leaf",
    name: "Mint Leaf",
    symbol: "MLEAF",
    kind: "pro",
    owner: SAMPLE_WALLET,
    supply: 1_000_000n,
    holders: [[SAMPLE_WALLET, 42n], ...others(20n, 15n, 10n, 8n, 5n)],
    links: ["website", "whitepaper", "github", "x"],
    launchpad: {
      description: "작은 화분에서 시작한 민트 농장을 주제로 만든 가상의 샘플 프로젝트입니다.",
      phase: "subscription",
      pool: 100_000n,
      targetWei: 10n * ETHER,
      tickets: 100,
      subscribers: 128,
    },
  },
  {
    id: "2",
    slug: "paper-boat",
    name: "Paper Boat",
    symbol: "PBOAT",
    kind: "basic",
    owner: OTHER_OWNER,
    supply: 5_000_000n,
    holders: [[OTHER_OWNER, 55n], ...others(18n, 12n, 10n), [SAMPLE_WALLET, 5n]],
    links: ["website", "telegram"],
    launchpad: {
      description: "종이배를 접어 띄우는 놀이를 주제로 만든 가상의 샘플 프로젝트입니다.",
      phase: "ticket",
      pool: 250_000n,
      targetWei: 5n * ETHER,
      tickets: 200,
      subscribers: 342,
    },
  },
  {
    id: "3",
    slug: "night-owl",
    name: "Night Owl",
    symbol: "NOWL",
    kind: "pro",
    owner: SAMPLE_WALLET,
    supply: 500_000n,
    holders: [[SAMPLE_WALLET, 30n], ...others(25n, 15n, 12n, 10n, 8n)],
    links: ["website", "x", "discord"],
    launchpad: {
      description: "늦은 밤에 일하는 사람들을 주제로 만든 가상의 샘플 프로젝트입니다.",
      phase: "ended",
      pool: 50_000n,
      targetWei: 20n * ETHER,
      tickets: 100,
      subscribers: 517,
    },
  },
  {
    id: "4",
    slug: "blue-marble",
    name: "Blue Marble",
    symbol: "BMRB",
    kind: "basic",
    owner: OTHER_OWNER,
    supply: 2_000_000n,
    holders: [[OTHER_OWNER, 60n], ...others(22n, 18n)],
    links: ["website"],
    launchpad: {
      description: "푸른 구슬을 모으는 게임을 주제로 만든 가상의 샘플 프로젝트입니다.",
      phase: "subscription",
      pool: 400_000n,
      targetWei: 8n * ETHER,
      tickets: 160,
      subscribers: 76,
    },
  },
  {
    id: "5",
    slug: "tiny-fox",
    name: "Tiny Fox",
    symbol: "TFOX",
    kind: "meme",
    owner: SAMPLE_WALLET,
    supply: 10_000_000n,
    holders: [[SAMPLE_WALLET, 70n], ...others(16n, 9n, 5n)],
    links: [],
  },
  {
    id: "6",
    slug: "wave-point",
    name: "Wave Point",
    symbol: "WAVEP",
    kind: "meme",
    owner: OTHER_OWNER,
    supply: 8_000_000n,
    holders: [[OTHER_OWNER, 80n], ...others(20n)],
    links: [],
  },
];

/** 기준 일정. 조회할 때 demoPhase에 맞춰 날짜를 옮긴다. */
const at = (day: number, hour: number) => new Date(Date.UTC(2026, 0, day, hour));
const baseSchedule = {
  subscriptionStartAt: at(1, 3),
  subscriptionEndAt: at(5, 3),
  ticketStartAt: at(6, 3),
  ticketEndAt: at(10, 3),
  lotteryStartAt: at(11, 3),
  lotteryEndAt: at(11, 4),
  redemptionAt: at(12, 3),
};

/** 샘플 토큰만 지우고 다시 넣는다. 여러 번 실행해도 결과가 같다. */
export async function seed(db: Db) {
  await db.transaction(async (tx) => {
    await tx.delete(tokens).where(inArray(tokens.address, samples.map((s) => sampleAddress(s.id))));

    for (const s of samples) {
      const address = sampleAddress(s.id);
      const imageUrl = `/samples/${s.slug}.svg`;
      const totalSupply = s.supply * UNIT;

      await tx.insert(tokens).values({
        address,
        name: s.name,
        symbol: s.symbol,
        imageUrl,
        totalSupply,
        kind: s.kind,
        ownerAddress: s.owner,
        ...permissions[s.kind],
      });
      await tx.insert(tokenHolders).values(
        s.holders.map(([holderAddress, percent]) => ({
          tokenAddress: address,
          holderAddress,
          balance: (totalSupply * percent) / 100n,
        })),
      );
      if (s.links.length > 0) {
        await tx.insert(socialLinks).values(
          s.links.map((type) => ({
            tokenAddress: address,
            type,
            url: `https://example.com/${s.slug}/${type}`,
          })),
        );
      }
      if (s.launchpad) {
        await tx.insert(launchpads).values({
          tokenAddress: address,
          description: s.launchpad.description,
          imageUrl,
          tokenPool: s.launchpad.pool * UNIT,
          targetAmountWei: s.launchpad.targetWei,
          winningTickets: s.launchpad.tickets,
          subscriberCount: s.launchpad.subscribers,
          demoPhase: s.launchpad.phase,
          ...baseSchedule,
        });
      }
    }
  });
}
