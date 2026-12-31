import { useRef, useState } from "react";
import { ApiError } from "../api/client";
import useDemoNotice from "./useDemoNotice";
import useToastNotification from "./useToastNotification";
import { useWorkspace } from "./useWorkspace";

/**
 * 체험 공간을 바꾸는 요청을 실행하고 결과를 안내한다.
 * 샘플 지갑이 아니면 요청하지 않고 데모 안내만 보여준다.
 */
export const useWorkspaceAction = () => {
  const { isSample, status, renew, refresh } = useWorkspace();
  const { showToast } = useToastNotification();
  const showDemoNotice = useDemoNotice();
  const [isPending, setIsPending] = useState(false);
  // 상태는 다음 렌더링에 바뀌므로, 빠르게 두 번 누른 경우는 ref로 막는다.
  const isBusy = useRef(false);

  const showFailure = async (error: ApiError) => {
    if (error.code === "WORKSPACE_REQUIRED") {
      try {
        await renew();
        showToast(
          "실행하지 못했습니다.",
          "새 체험 공간에서 다시 시도해 주세요.",
          "error"
        );
      } catch (renewError) {
        showToast((renewError as ApiError).message, "", "error");
      }
      return;
    }

    if (error.code === "CONNECTION_FAILED") {
      showToast(
        "응답을 받지 못했습니다.",
        "반영되었는지 확인한 뒤 다시 시도해 주세요.",
        "error"
      );
    } else {
      showToast(error.message, "", "error");
    }
    // 화면이 서버의 상태와 달라서 거절됐을 수 있다.
    refresh();
  };

  const run = async <T>(
    action: () => Promise<T>,
    onSuccess?: (result: T) => void
  ) => {
    if (!isSample) {
      showDemoNotice();
      return;
    }
    if (isBusy.current) return;

    isBusy.current = true;
    setIsPending(true);
    try {
      if (status !== "ready") {
        try {
          await renew();
        } catch (error) {
          showToast((error as ApiError).message, "", "error");
          return;
        }
      }

      const result = await action();
      showToast("데모에 반영했습니다.", "실제 거래는 아닙니다.", "success");
      refresh();
      onSuccess?.(result);
    } catch (error) {
      await showFailure(error as ApiError);
    } finally {
      isBusy.current = false;
      setIsPending(false);
    }
  };

  return { run, isPending };
};
