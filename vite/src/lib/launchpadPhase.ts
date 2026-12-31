import { Schedule } from "../api/types";

/** 각 단계가 끝나는 시각과, 진행 표시줄에서의 위치 */
const phases = [
  { name: "preSubscription", until: "subscriptionStartAt", step: 0, text: "구독 시작 전" },
  { name: "subscription", until: "subscriptionEndAt", step: 0, text: "구독 진행 중" },
  { name: "preTicket", until: "ticketStartAt", step: 1, text: "티켓 구매 전" },
  { name: "ticket", until: "ticketEndAt", step: 1, text: "티켓 구매 중" },
  { name: "preLottery", until: "lotteryStartAt", step: 2, text: "추첨 시작 전" },
  { name: "lottery", until: "lotteryEndAt", step: 2, text: "추첨 진행 중" },
  { name: "redemption", until: "redemptionAt", step: 3, text: "토큰 분배 전" },
] as const;

export const getLaunchpadPhase = (schedule: Schedule, now: number) => {
  const phase = phases.find(({ until }) => now < Date.parse(schedule[until]));
  if (!phase) return { name: "end", step: 4, text: "종료", msLeft: 0 } as const;

  const { name, step, text, until } = phase;
  return { name, step, text, msLeft: Date.parse(schedule[until]) - now };
};
