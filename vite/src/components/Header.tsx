import { Button, Flex, Input, Text } from "@chakra-ui/react";
import { FC } from "react";

const Header: FC = () => {
  return (
    <Flex
      minW="1280"
      mx="auto"
      h={16}
      justifyContent="space-between"
      alignItems="center"
      fontWeight="bold"
    >
      <Flex>
        <Text w={20} textAlign="center" alignSelf="center">
          로고
        </Text>
        <Input bgColor="white" placeholder="검색" size="md" w={360} />
      </Flex>
      <Flex gap={4}>
        <Button variant="ghost" borderColor="brand.500" borderWidth="2px">
          토큰
        </Button>
        <Button variant="ghost" borderColor="brand.500" borderWidth="2px">
          프리세일
        </Button>
        <Button
          mr={4}
          variant="ghost"
          borderColor="brand.500"
          borderWidth="2px"
        >
          지갑 연결
        </Button>
      </Flex>
    </Flex>
  );
};

export default Header;
