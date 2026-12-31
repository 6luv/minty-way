import { parseUnits } from "ethers";

/** 입력한 수량을 최소 단위로 바꾼다. 0보다 큰 올바른 수량이 아니면 `null`이다. */
export const parseAmount = (text: string, decimals = 18) => {
  try {
    const value = parseUnits(text.trim(), decimals);
    // 서버는 78자리까지 받는다.
    return value > 0n && value.toString().length <= 78 ? value : null;
  } catch {
    return null;
  }
};
