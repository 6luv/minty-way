import { Box, Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC } from "react";
import NewTokenCard from "../components/NewTokenCard";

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
          p={4}
        >
          <Text
            w="100%"
            textAlign="center"
            alignSelf="center"
            width="600px"
            mb={12}
          >
            <Text fontSize="100px" fontWeight="bold" mb={16}>
              Minty Way
            </Text>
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
            width="150px"
            borderWidth="2px"
            borderColor="brand.500"
            bgColor="brand.500"
            color="white"
            _hover={{
              bgColor: "white",
              color: "brand.500",
            }}
          >
            <Text fontWeight="bold" fontSize="23px">
              토큰 생성
            </Text>
          </Button>
        </Flex>
        <Flex flexGrow={0.3} justifyContent="center" alignItems="center">
          <Image
            src="../public/coin.png"
            alt="coin"
            width="400px"
            height="400px"
            mr={12}
            className="animated-image"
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
        <NewTokenCard />
      </Flex>
    </Flex>
  );
};

export default Home;
