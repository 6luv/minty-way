import { FC } from "react";
import { Flex, Text } from "@chakra-ui/react";
import { Schedule } from "../api/types";
import { useLaunchpadTimer } from "../hooks/useLaunchpadTimer";

interface LaunchpadTimerTextProps {
  schedule: Schedule;
}

const LaunchpadTimerText: FC<LaunchpadTimerTextProps> = ({ schedule }) => {
  const { timeLeft, phaseText } = useLaunchpadTimer(schedule);

  const totalSeconds =
    timeLeft.days * 86400 +
    timeLeft.hours * 3600 +
    timeLeft.minutes * 60 +
    timeLeft.seconds;

  return (
    <Flex
      w="full"
      mt={4}
      gap={2}
      justifyContent={totalSeconds > 0 ? "space-between" : "center"}
      flexWrap="wrap"
      fontSize={{ base: "16px", "2xl": "20px" }}
      fontWeight="bold"
      whiteSpace="nowrap"
    >
      <Text>{phaseText}</Text>
      {totalSeconds > 0 && (
        <Text>
          {timeLeft.days}일 {timeLeft.hours}시간 {timeLeft.minutes}분{" "}
          {timeLeft.seconds}초
        </Text>
      )}
    </Flex>
  );
};

export default LaunchpadTimerText;
