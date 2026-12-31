import { useEffect, useState } from "react";
import { Schedule } from "../api/types";
import { getLaunchpadPhase } from "../lib/launchpadPhase";

export const useLaunchpadTimer = (schedule: Schedule) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { name, step, text, msLeft } = getLaunchpadPhase(schedule, now);
  const seconds = Math.floor(msLeft / 1000);

  return {
    phase: name,
    step,
    phaseText: text,
    timeLeft: {
      days: Math.floor(seconds / 86400),
      hours: Math.floor(seconds / 3600) % 24,
      minutes: Math.floor(seconds / 60) % 60,
      seconds: seconds % 60,
    },
  };
};
