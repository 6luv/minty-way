import { isWalletAddress } from "../lib/wallet";
import { formatAmount } from "./formatAmount";
import { parseAmount } from "./parseAmount";

const MAX_RECIPIENTS = 100;

interface Sender {
  address?: string;
  /** 고른 토큰. 샘플 지갑이 아니면 없다. */
  token?: { balance: string; decimals: number };
}

/** "주소, 수량" 줄을 보낼 목록으로 바꾼다. 잘못된 곳이 있으면 이유를 던진다. */
export const parseRecipients = (text: string, { address, token }: Sender) => {
  const recipients = text.split(/\r\n|\r|\n/).flatMap((line, index) => {
    if (!line.trim()) return [];

    const [to, amountText, ...rest] = line.split(",").map((v) => v.trim());
    const fail = (reason: string) =>
      new Error(`${index + 1}번째 줄: ${reason}`);

    if (!isWalletAddress(to) || !amountText || rest.length > 0) {
      throw fail("주소와 수량을 쉼표로 나눠 입력해 주세요.");
    }
    if (to.toLowerCase() === address) {
      throw fail("자기 주소로는 보낼 수 없습니다.");
    }
    const amount = parseAmount(amountText, token?.decimals);
    if (!amount) {
      throw fail(
        `수량은 0보다 크고 소수점 아래 ${
          token?.decimals ?? 18
        }자리 이하인 숫자여야 합니다.`
      );
    }
    return [{ address: to, amount }];
  });

  if (recipients.length === 0) {
    throw new Error("보낼 주소와 수량을 입력해 주세요.");
  }
  if (recipients.length > MAX_RECIPIENTS) {
    throw new Error(`한 번에 ${MAX_RECIPIENTS}줄까지 보낼 수 있습니다.`);
  }

  const total = recipients.reduce((sum, { amount }) => sum + amount, 0n);
  if (token && total > BigInt(token.balance)) {
    const balance = formatAmount(token.balance, token.decimals);
    throw new Error(`보내는 수량의 합이 잔액 ${balance}개보다 많습니다.`);
  }

  return recipients.map(({ address, amount }) => ({
    address,
    amount: amount.toString(),
  }));
};
