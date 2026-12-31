import { Flex, Text } from "@chakra-ui/react";
import { Link } from "react-router-dom";

const linkItems = [
  { name: "토큰 생성", path: "/createToken" },
  { name: "토큰 관리", path: "/permissions" },
  { name: "다중 전송", path: "/multi" },
  { name: "런치패드", path: "/launchpad" },
];

/** 넓은 화면에서는 왼쪽 메뉴, 좁은 화면에서는 상단 아래의 가로 메뉴 */
const Sidebar = () => (
  <Flex
    as="nav"
    flexDir={{ base: "row", lg: "column" }}
    justifyContent={{ base: "space-around", lg: "flex-start" }}
    flexShrink={0}
    w={{ base: "full", lg: "176px", xl: "208px", "2xl": "240px" }}
    h={{ lg: "calc(100vh - 64px)" }}
    position={{ lg: "sticky" }}
    top={{ lg: "64px" }}
    p={{ base: 1, lg: 4 }}
    bgColor="backgroundColor"
    color="white"
    borderColor="white"
    borderRightWidth={{ base: 0, lg: "2px" }}
    borderBottomWidth={{ base: "1px", lg: 0 }}
  >
    {linkItems.map((link) => (
      <Flex
        as={Link}
        to={link.path}
        px={{ base: 2, lg: 4 }}
        py={{ base: 3, lg: 4 }}
        mb={{ lg: 2 }}
        borderRadius="md"
        _hover={{ bg: "hoverColor" }}
        key={link.name}
        justify="center"
      >
        <Text
          fontWeight="bold"
          fontSize={{ base: "16px", lg: "20px" }}
          whiteSpace="nowrap"
        >
          {link.name}
        </Text>
      </Flex>
    ))}
  </Flex>
);

export default Sidebar;
