import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";

interface Launchpad {
  subscriptionStartTime: number;
  subscriptionEndTime: number;
  snapshotStartTime: number;
  snapshotEndTime: number;
  ticketStartTime: number;
  ticketEndTime: number;
  lotteryStartTime: number;
  lotteryEndTime: number;
  redemptionTime: number;
}

export const useLaunchpadTimer = (launchpad: Launchpad) => {
  const { setStep } = useOutletContext<OutletContext>();

  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [currentPhase, setCurrentPhase] = useState<string>("subscription");

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();

      const subscriptionStartTime = new Date(launchpad.subscriptionStartTime);
      const subscriptionEndTime = new Date(launchpad.subscriptionEndTime);
      const snapshotEndTime = new Date(launchpad.snapshotEndTime);
      const ticketStartTime = new Date(launchpad.ticketStartTime);
      const ticketEndTime = new Date(launchpad.ticketEndTime);
      const lotteryStartTime = new Date(launchpad.lotteryStartTime);
      const lotteryEndTime = new Date(launchpad.lotteryEndTime);
      const redemptionTime = new Date(launchpad.redemptionTime);

      let targetDate;

      if (now < subscriptionStartTime) {
        targetDate = subscriptionStartTime;
        setCurrentPhase("preSubscription");
      } else if (now >= subscriptionStartTime && now < subscriptionEndTime) {
        targetDate = subscriptionEndTime;
        setCurrentPhase("subscription");
      } else if (now >= subscriptionEndTime && now < snapshotEndTime) {
        targetDate = snapshotEndTime;
        setCurrentPhase("snapshot");
      } else if (now >= snapshotEndTime && now < ticketStartTime) {
        targetDate = ticketStartTime;
        setCurrentPhase("preTicket");
      } else if (now >= ticketStartTime && now < ticketEndTime) {
        targetDate = ticketEndTime;
        setCurrentPhase("ticket");
      } else if (now >= ticketEndTime && now < lotteryStartTime) {
        targetDate = lotteryStartTime;
        setCurrentPhase("preLottery");
      } else if (now >= lotteryStartTime && now < lotteryEndTime) {
        targetDate = lotteryEndTime;
        setCurrentPhase("lottery");
      } else if (now >= lotteryEndTime && now < redemptionTime) {
        targetDate = redemptionTime;
        setCurrentPhase("redemption");
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        setCurrentPhase("end");
        return;
      }

      const difference = targetDate.getTime() - now.getTime();

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / (1000 * 60)) % 60);
        const seconds = Math.floor((difference / 1000) % 60);

        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [
    launchpad.subscriptionStartTime,
    launchpad.snapshotEndTime,
    launchpad.lotteryStartTime,
    launchpad.lotteryEndTime,
    launchpad.redemptionTime,
  ]);

  const getPhaseText = () => {
    switch (currentPhase) {
      case "preSubscription":
        return "구독 시작 전";
      case "subscription":
        return "구독 진행 중";
      case "snapshot":
        return "마지막 스냅샷 전";
      case "preTicket":
        return "티켓 구매 전";
      case "ticket":
        return "티켓 구매 중";
      case "preLottery":
        return "추첨 시작 전";
      case "lottery":
        return "추첨 진행 중";
      case "redemption":
        return "토큰 분배 전";
      case "end":
        return "토큰 분배 / ETH 환불";
    }
  };

  useEffect(() => {
    switch (currentPhase) {
      case "preSubscription":
        setStep(0);
        break;
      case "snapshot":
        setStep(1);
        break;
      case "preTicket":
        setStep(2);
        break;
      case "preLottery":
        setStep(3);
        break;
      case "redemption":
        setStep(4);
        break;
      case "end":
        setStep(5);
        break;
    }
  }, [currentPhase, setStep]);

  return { setStep, timeLeft, getPhaseText };
};
