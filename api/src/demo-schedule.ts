export interface Schedule {
  subscriptionStartAt: Date;
  subscriptionEndAt: Date;
  ticketStartAt: Date;
  ticketEndAt: Date;
  lotteryStartAt: Date;
  lotteryEndAt: Date;
  redemptionAt: Date;
}

export type DemoPhase = "subscription" | "ticket" | "ended";

const DAY = 86_400_000;
const dayOf = (date: Date) => Math.floor(date.getTime() / DAY);

const phaseStart = {
  subscription: "subscriptionStartAt",
  ticket: "ticketStartAt",
  ended: "redemptionAt",
} as const satisfies Record<DemoPhase, keyof Schedule>;

/**
 * 샘플 런치패드가 시간이 지나도 정해진 단계에 머물도록 일정을 하루 단위로 옮긴다.
 * 단계가 어제(UTC) 시작한 것으로 맞추므로, 2일 이상 이어지는 단계는 오늘 내내 유지된다.
 */
export function resolveSchedule(schedule: Schedule, phase: DemoPhase | null, now: Date): Schedule {
  const days = phase ? dayOf(now) - 1 - dayOf(schedule[phaseStart[phase]]) : 0;
  const move = (date: Date) => new Date(date.getTime() + days * DAY);
  return {
    subscriptionStartAt: move(schedule.subscriptionStartAt),
    subscriptionEndAt: move(schedule.subscriptionEndAt),
    ticketStartAt: move(schedule.ticketStartAt),
    ticketEndAt: move(schedule.ticketEndAt),
    lotteryStartAt: move(schedule.lotteryStartAt),
    lotteryEndAt: move(schedule.lotteryEndAt),
    redemptionAt: move(schedule.redemptionAt),
  };
}
