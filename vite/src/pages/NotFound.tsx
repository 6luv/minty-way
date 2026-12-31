import { Button, Flex, Text } from "@chakra-ui/react";
import { FC } from "react";
import { Link } from "react-router-dom";

const NotFound: FC = () => (
  <Flex
    flexDir="column"
    justifyContent="center"
    alignItems="center"
    gap={6}
    w="100%"
    h="85vh"
  >
    <Text color="white" fontWeight="bold" fontSize="24px">
      페이지를 찾을 수 없습니다.
    </Text>
    <Button
      as={Link}
      to="/"
      bgColor="teal"
      color="white"
      _hover={{ bgColor: "teal.400" }}
    >
      홈으로
    </Button>
  </Flex>
);

export default NotFound;
