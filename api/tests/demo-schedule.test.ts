import { describe, expect, it } from "vitest";
import { resolveSchedule, type DemoPhase, type Schedule } from "../src/demo-schedule";

const at = (day: number, hour = 3) => new Date(Date.UTC(2026, 0, day, hour));
const base: Schedule = {
  subscriptionStartAt: at(1),
  subscriptionEndAt: at(5),
  ticketStartAt: at(6),
  ticketEndAt: at(10),
  lotteryStartAt: at(11),
  lotteryEndAt: at(11, 4),
  redemptionAt: at(12),
};

function isIn(phase: DemoPhase, s: Schedule, now: Date) {
  if (phase === "subscription") return s.subscriptionStartAt <= now && now < s.subscriptionEndAt;
  if (phase === "ticket") return s.ticketStartAt <= now && now < s.ticketEndAt;
  return s.redemptionAt <= now;
}

describe("샘플 일정", () => {
  it.each<DemoPhase>(["subscription", "ticket", "ended"])(
    "1년이 넘게 지나도 %s 단계를 유지한다",
    (phase) => {
      const start = Date.UTC(2026, 11, 31);
      for (let hour = 0; hour < 24 * 400; hour++) {
        const now = new Date(start + hour * 3_600_000);
        expect(isIn(phase, resolveSchedule(base, phase, now), now), now.toISOString()).toBe(true);
      }
    },
  );

  it("같은 날(UTC)에는 바뀌지 않고, 간격을 유지한다", () => {
    const morning = resolveSchedule(base, "ticket", new Date("2027-03-01T00:00:00Z"));
    const night = resolveSchedule(base, "ticket", new Date("2027-03-01T23:59:59Z"));
    expect(night).toEqual(morning);
    expect(+morning.redemptionAt - +morning.subscriptionStartAt).toBe(
      +base.redemptionAt - +base.subscriptionStartAt,
    );
  });

  it("유지할 단계가 없으면 저장된 일정을 그대로 쓴다", () => {
    expect(resolveSchedule(base, null, new Date())).toEqual(base);
  });
});
