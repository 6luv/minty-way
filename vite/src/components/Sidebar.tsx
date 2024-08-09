import { Box, Flex, Text } from "@chakra-ui/react";
import { Link } from "react-router-dom";

const Sidebar = () => {
  const linkItems = [
    { name: "토큰 생성", icon: "../public/coin.png", path: "/" },
    { name: "토큰 관리", icon: "../public/coin.png", path: "/" },
    { name: "다중 전송", icon: "../public/coin.png", path: "/" },
    { name: "프리세일", icon: "../public/coin.png", path: "/" },
  ];

  return (
    <Box w="60" pos="fixed" h="full" bg="gray.700" color="white" p={4}>
      <Text fontSize="2xl" fontWeight="bold" mb={4}>
        My App
      </Text>
      {linkItems.map((link) => (
        <Flex
          as={Link}
          to={link.path}
          p={4}
          mb={2}
          borderRadius="md"
          _hover={{ bg: "gray.800" }}
          key={link.name}
          justify="center"
        >
          <Text fontWeight="bold" fontSize="20px" textAlign="center">
            {link.name}
          </Text>
        </Flex>
      ))}
    </Box>
  );
};

export default Sidebar;
