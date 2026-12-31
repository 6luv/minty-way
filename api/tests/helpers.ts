import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { ContractFactory, JsonRpcProvider, type JsonRpcSigner } from "ethers";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { toSteps, type Action } from "../../vite/src/chain/actions";
import multisend from "../../vite/src/chain/multisend.json";
import config from "../../vite/src/chain/sepolia.json";
import { createApp, type AppOptions } from "../src/app";
import { createRpc } from "../src/chain/rpc";
import { launchpads, tokenHolders, tokens } from "../src/db/schema";
import { RPC_URL } from "./chain-node";

export const UNKNOWN = "0x1111111111111111111111111111111111111111";
export const UNIT = 10n ** 18n;

export async function createEmptyDb() {
  const db = drizzle(new PGlite());
  await migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
  return db;
}

export const LEMON = "0xde30000000000000000000000000000000000001";
export const HOLDER = "0xde300000000000000000000000000000000000ff";

/** 조회만 시험할 때 쓰는 데이터. 체인을 읽지 않는다. */
export async function createSeededDb() {
  const db = await createEmptyDb();
  const token = { totalSupply: 1000n, kind: "meme", ownerAddress: HOLDER, syncedBlock: 1 } as const;
  await db.insert(tokens).values([
    { ...token, address: LEMON, name: "Lemon 100%", symbol: "LTEA" },
    { ...token, address: LEMON.replace(/1$/, "2"), name: "Apple_Pie", symbol: "APIE" },
    { ...token, address: LEMON.replace(/1$/, "3"), name: "Hidden", symbol: "HIDE", isHidden: true },
  ]);
  await db.insert(tokenHolders).values([
    { tokenAddress: LEMON, holderAddress: HOLDER, balance: 333n, syncedBlock: 1 },
    { tokenAddress: LEMON, holderAddress: UNKNOWN, balance: 0n, syncedBlock: 1 },
  ]);
  const day = (n: number) => new Date(Date.UTC(2026, 0, n));
  await db.insert(launchpads).values({
    tokenAddress: LEMON,
    address: LEMON.replace(/1$/, "a"),
    description: "레몬차 이야기",
    tokenPool: 100n * UNIT,
    targetAmountWei: 50n,
    winningTickets: 5,
    subscriptionStartAt: day(1),
    subscriptionEndAt: day(2),
    ticketStartAt: day(2),
    ticketEndAt: day(3),
    lotteryStartAt: day(3),
    lotteryEndAt: day(4),
    redemptionAt: day(4),
    syncedBlock: 1,
  });
  return db;
}

export async function createChainApp(options: AppOptions = {}) {
  const db = await createEmptyDb();
  const provider = new JsonRpcProvider(RPC_URL, undefined, { cacheTimeout: -1 });
  const [seller, buyer, other] = (await Promise.all([0, 1, 2].map((i) => provider.getSigner(i)))) as [
    JsonRpcSigner,
    JsonRpcSigner,
    JsonRpcSigner,
  ];
  const app = createApp(db, { rpc: createRpc(RPC_URL), ...options });

  const artifact = new URL(
    "../../vite/cache/artifacts/contracts/points/pointsManager.sol/PointsManager.json",
    import.meta.url,
  );
  const points = JSON.parse(await readFile(artifact, "utf8"));
  const deploy = async ({ abi, bytecode }: { abi: any; bytecode: string }) => {
    const contract = await new ContractFactory(abi, bytecode, seller).deploy();
    await contract.waitForDeployment();
    return contract.getAddress();
  };
  const contracts = {
    ...config,
    pointsManager: await deploy(points),
    multisend: await deploy(multisend),
  };

  const post = (body: unknown, path = "/api/transactions", method = "POST") =>
    app.request(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  /** 화면처럼 거래를 순서대로 보내고, 끝날 때마다 API에 알린다. */
  const act = async (signer: JsonRpcSigner, action: Action, winners?: [string, number][]) => {
    let deployed = "";
    let result: any;
    for (const step of toSteps(action, { from: signer.address, winners, contracts })) {
      const receipt = await (await signer.sendTransaction(step(deployed))).wait();
      deployed ||= receipt!.contractAddress?.toLowerCase() ?? "";
      const description = action.type === "createLaunchpad" ? action.description : undefined;
      const res = await post({ hash: receipt!.hash, description });
      result = { status: res.status, body: await res.json(), hash: receipt!.hash, deployed: result?.deployed || deployed };
      if (!res.ok) break;
    }
    return result;
  };

  const get = async (path: string) => (await app.request(path)).json() as Promise<any>;
  const now = async () => (await provider.getBlock("latest"))!.timestamp;
  const skip = async (seconds: number) => {
    await provider.send("evm_increaseTime", [seconds]);
    await provider.send("evm_mine", []);
  };
  return { db, app, provider, seller, buyer, other, contracts, act, post, get, now, skip };
}
export type ChainApp = Awaited<ReturnType<typeof createChainApp>>;

export const createToken = (kind: "meme" | "basic" | "pro", name = "Lemon Tea"): Action => ({
  type: "createToken",
  kind,
  name,
  symbol: "LTEA",
  totalSupply: (1000n * UNIT).toString(),
});
