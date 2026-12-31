import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { ApiError, requestJson, sendToWorkspace } from "../api/client";
import { Workspace } from "../api/types";
import useToastNotification from "./useToastNotification";

const EXPIRES_AT_KEY = "workspaceExpiresAt";
const LIFETIME_MS = 24 * 60 * 60 * 1000;

let creating: Promise<Workspace> | null = null;

/** 체험 공간을 조회하고, 없으면 만든다. 여러 곳에서 불러도 만들기 요청은 함께 쓴다. */
const openWorkspace = async () => {
  try {
    return await requestJson<Workspace>("/api/workspace");
  } catch (error) {
    if ((error as ApiError).code !== "WORKSPACE_REQUIRED") throw error;
  }

  creating ??= sendToWorkspace<Workspace>("POST", "").finally(() => {
    creating = null;
  });
  return creating;
};

interface State {
  /** `failed`이면 공용 샘플을 보여준다. */
  status: "loading" | "ready" | "failed";
  points: number | null;
  expiresAt: string | null;
  /** 이전에 읽은 데이터를 더 보여주면 안 될 때 늘어난다. */
  epoch: number;
}

const cleared = (status: "loading" | "failed", epoch: number): State => ({
  status,
  points: null,
  expiresAt: null,
  epoch,
});

/** 샘플 지갑의 체험 공간을 관리한다. `Layout`에서 한 번만 쓴다. */
export const useWorkspaceState = (isSample: boolean) => {
  const { showToast } = useToastNotification();
  const [state, setState] = useState<State>(() => cleared("loading", 0));
  const [version, setVersion] = useState(0);
  // 늦게 도착한 이전 응답이 최신 상태를 덮지 않게 한다.
  const latestCall = useRef(0);

  const apply = useCallback(
    ({ points, expiresAt }: Workspace, isReset = false) => {
      const previous = localStorage.getItem(EXPIRES_AT_KEY);
      localStorage.setItem(EXPIRES_AT_KEY, expiresAt);

      // 방문자의 시계 대신, 새 공간이 만들어진 서버 시각과 비교한다.
      const createdAt = Date.parse(expiresAt) - LIFETIME_MS;
      if (previous && Date.parse(previous) <= createdAt) {
        showToast("체험 공간이 끝나 새로 시작했습니다.", "", "info", 5000);
      }

      setState((prev) => {
        const isReplaced = !!prev.expiresAt && prev.expiresAt !== expiresAt;
        const epoch = prev.epoch + (isReset || isReplaced ? 1 : 0);
        return { status: "ready", points, expiresAt, epoch };
      });
    },
    [showToast]
  );

  /** 체험 공간이 없을 때 새로 연다. 만들 수 없으면 이유를 던진다. */
  const renew = useCallback(async () => {
    const call = ++latestCall.current;
    try {
      const workspace = await openWorkspace();
      if (call === latestCall.current) apply(workspace);
    } catch (error) {
      if (call === latestCall.current) {
        setState((prev) =>
          cleared("failed", prev.epoch + (prev.status === "ready" ? 1 : 0))
        );
      }
      throw error;
    }
  }, [apply]);

  /** 보고 있는 화면을 유지한 채 데이터와 포인트를 다시 읽는다. */
  const refresh = useCallback(async () => {
    setVersion((count) => count + 1);
    const call = ++latestCall.current;
    try {
      const workspace = await openWorkspace();
      if (call === latestCall.current) apply(workspace);
    } catch {
      // 체험 공간이 사라졌다면 화면의 조회 요청이 다시 연다.
    }
  }, [apply]);

  const reset = useCallback(async () => {
    const workspace = await sendToWorkspace<Workspace>("POST", "/reset");
    latestCall.current++;
    apply(workspace, true);
  }, [apply]);

  useEffect(() => {
    if (!isSample) return;

    const calls = latestCall;
    renew().catch(() => {
      // 이유는 방문자가 실행 버튼을 눌렀을 때 안내한다.
    });

    return () => {
      calls.current++;
      setState((prev) => cleared("loading", prev.epoch + 1));
    };
  }, [isSample, renew]);

  return { ...state, isSample, version, renew, refresh, reset };
};

export const WorkspaceContext = createContext<ReturnType<
  typeof useWorkspaceState
> | null>(null);

export const useWorkspace = () => useContext(WorkspaceContext)!;
