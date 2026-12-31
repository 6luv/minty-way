import { Link, useToast } from "@chakra-ui/react";
import { useRef, useState } from "react";
import {
  forgetTransaction,
  rememberTransaction,
  syncTransaction,
} from "../api/transactions";
import { Action, toSteps } from "../chain/actions";
import {
  explainError,
  prepareWinners,
  sendStep,
  transactionUrl,
} from "../lib/sepolia";
import { useRefresh } from "./useRefresh";
import { useWallet } from "./useWallet";

const TOAST_ID = "transaction";

/** 연결한 지갑으로 거래를 보내고, 블록에 들어가 목록에 반영된 뒤에만 성공으로 안내한다. */
export const useChainAction = () => {
  const { wallet, openWalletModal } = useWallet();
  const { refresh } = useRefresh();
  const toast = useToast();
  const [isPending, setIsPending] = useState(false);
  // 상태는 다음 렌더링에 바뀌므로, 빠르게 두 번 누른 경우는 ref로 막는다.
  const isBusy = useRef(false);

  const notify = (
    status: "loading" | "success" | "error",
    title: string,
    { reason, hash }: { reason?: string; hash?: string } = {}
  ) => {
    const options = {
      status,
      title,
      description: hash ? (
        <Link href={transactionUrl(hash)} isExternal textDecor="underline">
          거래 보기
        </Link>
      ) : (
        reason
      ),
      duration: status === "loading" ? null : 6000,
      isClosable: status !== "loading",
      position: "top-right" as const,
    };
    if (toast.isActive(TOAST_ID)) toast.update(TOAST_ID, options);
    else toast({ id: TOAST_ID, ...options });
  };

  /** 지갑이 필요한 일을 한 번에 하나씩 한다. */
  const runTask = async (task: (account: string) => Promise<void>) => {
    if (!wallet) {
      openWalletModal();
      return;
    }
    if (isBusy.current) return;

    isBusy.current = true;
    setIsPending(true);
    try {
      await task(wallet.address);
    } finally {
      isBusy.current = false;
      setIsPending(false);
      refresh();
    }
  };

  const run = (action: Action, onSuccess?: (tokenAddress: string) => void) =>
    runTask(async (account) => {
      let done = 0;
      let deployed = "";
      let tokenAddress = "";
      let hash = "";
      let isMined = false;
      const description =
        action.type === "createLaunchpad" ? action.description : undefined;

      try {
        const winners = await prepareWinners(action);
        const steps = toSteps(action, { from: account, winners });
        for (const toStep of steps) {
          const count = steps.length > 1 ? ` (${done + 1}/${steps.length})` : "";
          notify("loading", `지갑에서 거래를 확인해 주세요.${count}`);
          isMined = false;
          const transaction = await sendStep(
            account,
            toStep(deployed),
            done > 0
          );
          hash = transaction.hash;
          rememberTransaction({ hash, description });
          notify("loading", `블록에 들어가기를 기다리고 있습니다.${count}`, { hash });

          const receipt = await transaction.wait().catch((error) => {
            // 실패한 거래는 다시 확인할 것이 없다.
            forgetTransaction(hash);
            throw error;
          });
          isMined = true;
          const result = await syncTransaction({ hash, description });
          deployed ||= receipt?.contractAddress ?? "";
          tokenAddress ||= result.tokenAddress ?? "";
          done++;
        }
      } catch (error) {
        const title = isMined
          ? "거래는 끝났지만 목록에 반영하지 못했습니다."
          : done > 0
          ? "앞의 거래만 끝나고 멈췄습니다."
          : "실행하지 못했습니다.";
        notify("error", title, { reason: explainError(error) });
        return;
      }
      notify("success", "Sepolia에 반영했습니다.", { hash });
      onSuccess?.(tokenAddress);
    });

  return { run, runTask, notify, isPending };
};
