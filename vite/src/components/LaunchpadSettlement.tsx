import { Button, Flex, Text } from "@chakra-ui/react";
import { FC } from "react";
import { LaunchpadDetail } from "../api/types";
import { Action } from "../chain/actions";
import { getLaunchpadPhase } from "../lib/launchpadPhase";
import { SaleState } from "../lib/sepolia";
import { formatAmount } from "../utils/formatAmount";

interface LaunchpadSettlementProps {
  launchpad: LaunchpadDetail;
  sale: SaleState;
  phase: ReturnType<typeof getLaunchpadPhase>["name"];
  isLoading: boolean;
  run: (action: Action) => void;
}

/** 판매할 토큰 맡기기부터 추첨, 수령, 환불, 판매금 받기까지. 할 수 있는 것만 보여준다. */
const LaunchpadSettlement: FC<LaunchpadSettlementProps> = ({
  launchpad,
  sale,
  phase,
  isLoading,
  run,
}) => {
  const { launchpadAddress, tokenAddress, tokenPool, ticketPriceWei } = launchpad;
  const { isSeller, isDrawn, isCancelled, isRedeemed, tickets, wins } = sale;
  const missing = BigInt(tokenPool) - sale.deposited;
  const isEnded = phase === "end" && isDrawn;
  const refundTickets = isCancelled ? tickets : isEnded ? tickets - wins : 0;
  const refund = formatAmount(
    (BigInt(ticketPriceWei) * BigInt(refundTickets)).toString()
  );
  const onSale = (
    type: "draw" | "claim" | "refund" | "redeem" | "returnTokens"
  ): Action => ({ type, launchpad: launchpadAddress });

  const actions: [isShown: boolean, label: string, action: Action][] = [
    [
      isSeller && !isDrawn && !isCancelled && missing > 0n,
      "판매할 토큰 맡기기",
      {
        type: "transfer",
        token: tokenAddress,
        recipients: [{ address: launchpadAddress, amount: missing.toString() }],
      },
    ],
    [
      isSeller && phase === "lottery" && !isDrawn && !isCancelled,
      "추첨하기",
      onSale("draw"),
    ],
    [isEnded && wins > 0, "당첨 토큰 받기", onSale("claim")],
    [refundTickets > 0, `${refund} ETH 환불받기`, onSale("refund")],
    [isSeller && isEnded && !isRedeemed, "판매금 받기", onSale("redeem")],
    [
      isSeller && isCancelled && sale.deposited > 0n,
      "토큰 돌려받기",
      onSale("returnTokens"),
    ],
  ];

  const message = isCancelled
    ? "판매가 취소되었습니다."
    : isDrawn && tickets > 0
    ? `${tickets}장 중 ${wins}장 당첨`
    : phase === "lottery" && !isDrawn && !isSeller
    ? "판매자의 추첨을 기다리고 있습니다."
    : null;

  return (
    <Flex flexDir="column" alignItems="center" gap={3}>
      {message && (
        <Text fontWeight="bold" fontSize="20px">
          {message}
        </Text>
      )}
      {actions
        .filter(([isShown]) => isShown)
        .map(([, label, action]) => (
          <Button
            key={action.type}
            bgColor="teal"
            color="white"
            _hover={{ bgColor: "teal.400" }}
            isLoading={isLoading}
            onClick={() => run(action)}
          >
            {label}
          </Button>
        ))}
    </Flex>
  );
};

export default LaunchpadSettlement;
