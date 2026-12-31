import { FC } from "react";
import { Flex, Text } from "@chakra-ui/react";
import { Schedule } from "../api/types";
import { useLaunchpadTimer } from "../hooks/useLaunchpadTimer";

interface LaunchpadTimerProps {
  schedule: Schedule;
}

const LaunchpadTimer: FC<LaunchpadTimerProps> = ({ schedule }) => {
  const { timeLeft, phaseText } = useLaunchpadTimer(schedule);

  const totalSeconds =
    timeLeft.days * 86400 +
    timeLeft.hours * 3600 +
    timeLeft.minutes * 60 +
    timeLeft.seconds;

  return (
    <Flex flexDir="column" gap={8} justifyContent="center" alignItems="center">
      <Flex flexDir="column" alignItems="center">
        <Text fontSize="28px" fontWeight="bold" mt={4}>
          {phaseText}
        </Text>
        {totalSeconds > 0 && (
          <Flex justifyContent="center" gap={{ base: 2, "2xl": 4 }} mt={4}>
            {[
              timeLeft.days,
              timeLeft.hours,
              timeLeft.minutes,
              timeLeft.seconds,
            ].map((value, i) => (
              <Flex
                key={i}
                justifyContent="center"
                alignItems="center"
                bgColor="teal"
                borderRadius="xl"
                boxSize={{ base: 14, "2xl": 16 }}
              >
                <Text fontWeight="bold" fontSize="24px">
                  {value}
                </Text>
              </Flex>
            ))}
          </Flex>
        )}
      </Flex>
    </Flex>
  );
};

export default LaunchpadTimer;
