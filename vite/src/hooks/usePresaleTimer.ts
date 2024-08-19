import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";

interface Presale {
  subscriptionStartTime: string;
  snapshotStartTime: string;
  snapshotEndTime: string;
  lotteryStartTime: string;
  lotteryEndTime: string;
  redemptionTime: string;
}

export const usePresaleTimer = (presale: Presale) => {
  const { setStep } = useOutletContext<OutletContext>();

  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [currentPhase, setCurrentPhase] = useState<string>("subscription"); // 현재 단계

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();

      const subscriptionStartTime = new Date(presale.subscriptionStartTime);
      const snapshotEndTime = new Date(presale.snapshotEndTime);
      const lotteryStartTime = new Date(presale.lotteryStartTime);
      const lotteryEndTime = new Date(presale.lotteryEndTime);
      const redemptionTime = new Date(presale.redemptionTime);

      let targetDate;

      if (now < subscriptionStartTime) {
        targetDate = subscriptionStartTime;
        setCurrentPhase("subscription");
      } else if (now >= subscriptionStartTime && now < snapshotEndTime) {
        targetDate = snapshotEndTime;
        setCurrentPhase("snapshot");
        setStep(1);
      } else if (now >= snapshotEndTime && now < lotteryStartTime) {
        targetDate = lotteryStartTime;
        setCurrentPhase("lottery");
        setStep(2);
      } else if (now >= lotteryStartTime && now < lotteryEndTime) {
        targetDate = lotteryEndTime;
        setCurrentPhase("lotteryIng");
      } else if (now >= lotteryEndTime && now < redemptionTime) {
        targetDate = redemptionTime;
        setCurrentPhase("redemption");
        setStep(3);
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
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
    presale.subscriptionStartTime,
    presale.snapshotEndTime,
    presale.lotteryStartTime,
    presale.lotteryEndTime,
    presale.redemptionTime,
  ]);

  const getPhaseText = () => {
    switch (currentPhase) {
      case "subscription":
        return "구독 시작 전";
      case "snapshot":
        return "마지막 스냅샷";
      case "lottery":
        return "추첨 시작 전";
      case "lotteryIng":
        return "추첨 진행중";
      case "redemption":
        return "토큰 분배 전";
      default:
        setStep(4);
        return "프리세일이 종료되었습니다.";
    }
  };

  return { setStep, timeLeft, getPhaseText };
};
