import { createContext, useContext } from "react";

interface Refresh {
  /** 거래가 반영될 때마다 늘어난다. 바뀌면 화면의 데이터를 다시 읽는다. */
  version: number;
  refresh: () => void;
}

export const RefreshContext = createContext<Refresh>({
  version: 0,
  refresh: () => {},
});

export const useRefresh = () => useContext(RefreshContext);
