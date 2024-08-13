import { Flex, Text } from "@chakra-ui/react";
import { FC } from "react";

const Home: FC = () => {
  return (
    <Flex w="100%" flexDir="column">
      <Flex bgColor="green.100" flexGrow={0.75} >
        <Text w="100%" textAlign="center" alignSelf="center">
          소개
        </Text>
      </Flex>
      <Flex flexGrow={0.25}>
        <Text w="100%" textAlign="center" alignSelf="center">
          토큰 리스트
        </Text>
      </Flex>
    </Flex>
  );
};

export default Home;
