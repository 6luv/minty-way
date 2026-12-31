import { useEffect, useState } from "react";
import { LaunchpadDetail } from "../api/types";
import { readSale, SaleState } from "../lib/sepolia";
import { useRefresh } from "./useRefresh";
import { useWallet } from "./useWallet";

const RELOAD_MS = 15_000;

/** 판매와 내 참여 상태를 체인에서 바로 읽는다. 단계는 시간이 지나면 바뀌어 주기적으로 다시 읽는다. */
export const useSale = (launchpad: LaunchpadDetail) => {
  const { wallet } = useWallet();
  const { version } = useRefresh();
  const { launchpadAddress, tokenAddress } = launchpad;
  const account = wallet?.address;
  const key = `${launchpadAddress} ${account}`;
  const [result, setResult] = useState<{ key: string; sale: SaleState } | null>(null);

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      try {
        const sale = await readSale({ launchpadAddress, tokenAddress }, account);
        if (isActive) setResult({ key, sale });
      } catch {
        // 다음 주기에 다시 읽는다.
      }
    };
    load();
    const timer = setInterval(load, RELOAD_MS);
    return () => {
      isActive = false;
      clearInterval(timer);
    };
  }, [key, launchpadAddress, tokenAddress, account, version]);

  return result?.key === key ? result.sale : null;
};
