import { Box, Text } from "@chakra-ui/react";
import React from "react";
import { truncateAddress } from "../utils/formatting";

interface CustomPieTooltipProps {
  active?: boolean;
  payload?: { payload: { name: string; percentage: number; amount: string } }[];
}

const CustomPieTooltip: React.FC<CustomPieTooltipProps> = ({
  active,
  payload,
}) => {
  if (active && payload && payload.length) {
    const { name, percentage, amount } = payload[0].payload;
    return (
      <Box
        w="full"
        bg="gray.700"
        border="2px"
        borderColor="teal"
        p={4}
        borderRadius="md"
        boxShadow="md"
      >
        <Text fontSize="lg" color="white" fontWeight="bold">
          {truncateAddress(name)}
        </Text>
        <Text fontSize="md" color="white" fontWeight="bold">
          {amount} ({percentage}%)
        </Text>
      </Box>
    );
  }

  return null;
};

export default CustomPieTooltip;
