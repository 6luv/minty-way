import { formatUnits } from "ethers";

/** 최소 단위의 정수 문자열을 읽기 쉬운 수량으로 바꾼다. 큰 수도 정확도를 잃지 않는다. */
export const formatAmount = (value: string, decimals = 18) => {
  const [whole, fraction] = formatUnits(value, decimals).split(".");
  const amount = BigInt(whole).toLocaleString();
  return !fraction || fraction === "0" ? amount : `${amount}.${fraction}`;
};
