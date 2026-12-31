import { Box, Flex } from "@chakra-ui/react";
import { FC, ReactNode } from "react";

/** 목록과 입력 화면이 함께 쓰는 테두리 상자. 내용이 길면 페이지가 스크롤된다. */
const PageBox: FC<{ children: ReactNode }> = ({ children }) => (
  <Flex
    justifyContent="center"
    px={{ base: 3, lg: 6 }}
    py={{ base: 4, lg: 8 }}
    color="white"
  >
    <Box
      w="full"
      maxW="1344px"
      minW={0}
      minH={{ base: "60vh", lg: "calc(100vh - 128px)" }}
      p={{ base: 4, lg: 6 }}
      borderRadius="lg"
      bgColor="boxColor"
      boxShadow="lg"
      border="3px solid"
      borderColor="teal"
    >
      {children}
    </Box>
  </Flex>
);

export default PageBox;
