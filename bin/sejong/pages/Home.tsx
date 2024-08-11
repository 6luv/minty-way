import { Box, Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC } from "react";

const Home: FC = () => {
  return (
    <Flex w="100%" h="100vh" flexDir="column">
      <Flex
        flexGrow={0.8}
        mt={16}
        borderBottomColor="dark-gray"
        borderBottomWidth="2px"
      >
        <Flex
          flexDir="column"
          justifyContent="center"
          alignItems="center"
          flexGrow={0.75}
          p={4} // Padding to add spacing around the text and button
        >
          <Text
            w="100%"
            textAlign="center"
            alignSelf="center"
            width="600px"
            mb={12}
          >
            <Box as="span" color="brand.500" fontWeight="bold">
              로렘 입숨
            </Box>{" "}
            돌로르 시트 아멧, 컨센터 아디핀시스 엘리트. 비바무스 라키니아 오디오
            비타에 베스틸룸. 섭텐디세 포텐티. 우트 아이드 렉투스 아 리굴라
            다푸비스 볼루파트. 인테거 논 주스토 오르시.{" "}
            <Box as="span" color="brand.500" fontWeight="bold">
              크라스 인테르덤
            </Box>{" "}
            라쿠스 논 엑스 딕텀, 네크 바리우스 니시 알리에트. 널라 파실리시.
            파셀루스 앳 사기티스 엘리트. 남 악 셈퍼 라쿠스. 넙 벨 오디오 유
            주스토 파우키부스 에피시투르.
          </Text>
          <Button
            variant="ghost"
            width="100px"
            borderWidth="2px"
            borderColor="brand.500"
            bgColor="white"
            color="black"
            _hover={{
              bgColor: "brand.500",
              color: "white",
            }}
            boxShadow="3px 3px 0 rgba(0, 0, 0, 0.5), -3px -3px 0 rgba(0, 0, 0, 0)"
          >
            <Text fontWeight="bold" fontSize="lg">
              토큰 생성
            </Text>
          </Button>
        </Flex>
        <Flex flexGrow={0.3} justifyContent="center" alignItems="center">
          <Image
            src="../public/coin.jpg"
            alt="coin"
            width="400px"
            height="400px"
            mr={12}
          />
        </Flex>
      </Flex>
      <Flex
        flexGrow={0.2}
        justifyContent="center"
        alignItems="center"
        gap={4}
        p={4}
      >
        <Button
          display="flex"
          flexDir="column"
          alignItems="center"
          justifyContent="center"
          p={4}
          borderWidth="1px"
          borderColor="brand.500"
          bgColor="white"
          _hover={{ borderColor: "brand.500" }}
          height="auto"
          maxW="fit-content"
        >
          <Image src="../public/coin.jpg" alt="coin" w="40px" h="40px" />
          <Text fontSize="sm" mt={2}>
            Name
          </Text>
          <Text fontSize="sm">Symbol</Text>
        </Button>
        <Button
          display="flex"
          flexDir="column"
          alignItems="center"
          justifyContent="center"
          p={4}
          borderWidth="1px"
          borderColor="brand.500"
          bgColor="white"
          _hover={{ borderColor: "brand.500" }}
          height="auto"
          maxW="fit-content"
        >
          <Image src="../public/coin.jpg" alt="coin" w="40px" h="40px" />
          <Text fontSize="sm" mt={2}>
            Name
          </Text>
          <Text fontSize="sm">Symbol</Text>
        </Button>
      </Flex>
    </Flex>
  );
};

export default Home;
