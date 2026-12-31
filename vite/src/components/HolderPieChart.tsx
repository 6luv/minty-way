import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Box } from "@chakra-ui/react";
import { TokenHolder } from "../api/types";
import { formatAmount } from "../utils/formatAmount";
import CustomPieTooltip from "./CustomPieTooltip";

interface HolderPieChartProps {
  holders: TokenHolder[];
  decimals: number;
}

const Colors = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"];

const HolderPieChart: React.FC<HolderPieChartProps> = ({
  holders,
  decimals,
}) => {
  const data = holders.slice(0, 10).map((holder) => ({
    name: holder.address,
    percentage: holder.percentage,
    amount: formatAmount(holder.balance, decimals),
  }));

  return (
    <Box w="100%" h="100%">
      <ResponsiveContainer width="100%" height={200}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            fill="#8884d8"
            paddingAngle={5}
            dataKey="percentage"
          >
            {data.map((_, index) => (
              <Cell
                key={`cell-${index}`}
                fill={Colors[index % Colors.length]}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomPieTooltip />} />
        </PieChart>
      </ResponsiveContainer>
    </Box>
  );
};

export default HolderPieChart;
