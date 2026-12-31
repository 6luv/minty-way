import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export const RPC_URL = "http://127.0.0.1:8599";

/** 실제 컨트랙트로 확인하도록 로컬 체인을 띄운다. */
export default async function setup() {
  const node = spawn("npx", ["hardhat", "node", "--hostname", "127.0.0.1", "--port", "8599"], {
    cwd: fileURLToPath(new URL("../../vite", import.meta.url)),
    stdio: "ignore",
    detached: true,
  });
  const stop = () => {
    process.kill(-node.pid!);
  };

  for (let i = 0; i < 100; i++) {
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] });
    const headers = { "Content-Type": "application/json" };
    if (await fetch(RPC_URL, { method: "POST", headers, body }).then((r) => r.ok, () => false)) return stop;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  stop();
  throw new Error("로컬 체인을 시작하지 못했습니다.");
}
