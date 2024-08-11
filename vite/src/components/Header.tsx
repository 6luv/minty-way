import { Flex, Input, Text } from "@chakra-ui/react";
import { FC } from "react";
import HeaderNav from "./HeaderNav";

const Header: FC = () => {
  return (
    <Flex
      position="fixed"
      top={0}
      left={0}
      width="full"
      h={16}
      justifyContent="space-between"
      alignItems="center"
      fontWeight="bold"
      bgColor="gray.700"
      borderBottomColor="dark-gray"
      borderBottomWidth="2px"
    >
      <Flex>
        <Text w={20} textAlign="center" alignSelf="center" color="white">
          로고
        </Text>
        <Input bgColor="white" placeholder="검색" size="md" w={360} />
      </Flex>
      <Flex gap={2}>
        <HeaderNav text="토큰 생성" />
        <HeaderNav text="토큰 관리" menu={true} />
        <HeaderNav text="다중 전송" />
        <HeaderNav text="프리세일" />
        <HeaderNav text="지갑 연결" />
      </Flex>
    </Flex>
  );
};

export default Header;
