import { Button, Flex, Input, Text } from "@chakra-ui/react";
import { FC } from "react";

const Header: FC = () => {
  return (
    <Flex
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
        <Button>토큰</Button>
        <Button>프리세일</Button>
        <Button mr={4}>지갑 연결</Button>
      </Flex>
    </Flex>
  );
};

export default Header;
