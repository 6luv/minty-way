import { Box, Button, Divider, Flex, Image, Text } from "@chakra-ui/react";
import { FC, useState } from "react";
import NewTokenCard from "../components/NewTokenCard";
import { useNavigate } from "react-router-dom";
import { useApi } from "../api/client";
import { List, TokenSummary } from "../api/types";
import StatusMessage from "../components/StatusMessage";

const Home: FC = () => {
  const [imageSrc, setImageSrc] = useState("/token_create.webp");
  const { data, error, retry } = useApi<List<TokenSummary>>("/api/tokens");
  const navigator = useNavigate();

  return (
    <Flex
      w="100%"
      minH="calc(100vh - 64px)"
      flexDir="column"
      bgColor="backgroundColor"
    >
      <Flex
        flex={1}
        flexDir={{ base: "column", lg: "row" }}
        borderBottomColor="dark-gray"
        borderBottomWidth="2px"
      >
        <Flex
          flexDir="column"
          justifyContent="center"
          alignItems="center"
          flex={1}
          minW={0}
          p={4}
        >
          <Text
            as="div"
            w="100%"
            alignSelf="center"
            maxW="800px"
            mb={{ base: 6, "2xl": 12 }}
            color="white"
            fontWeight="bold"
            fontSize="20px"
          >
            <Text
              textAlign="center"
              fontSize={{ base: "44px", md: "64px", xl: "72px", "2xl": "96px" }}
              fontWeight="bold"
              mb={{ base: 4, "2xl": 8 }}
              color="white"
            >
              Minty Way
            </Text>
            <Flex flexDir="column" ml={{ base: 0, xl: 10, "2xl": 24 }}>
              <Text as="div" fontWeight="bold" fontSize="24px" textAlign="left">
                <Box
                  as="span"
                  color="teal.400"
                  fontSize="24px"
                  fontWeight="bold"
                >
                  클릭 한번으로 토큰 생성
                  <Divider my={2} w="32%" minW="200px" />
                </Box>
              </Text>

              <Text
                fontWeight="bold"
                fontSize={{ base: "16px", "2xl": "18px" }}
              >
                손쉽게 ERC20 토큰을 생성하세요!
              </Text>
              <Text
                fontWeight="bold"
                fontSize={{ base: "16px", "2xl": "18px" }}
              >
                스마트 계약을 통해 맞춤형 코인을 생성하고 블록체인 네트워크에
                배포할 수 있습니다
              </Text>

              <Text
                as="div"
                mt={2}
                fontWeight="bold"
                fontSize="28px"
                textAlign="left"
              >
                <Box
                  as="span"
                  color="teal.400"
                  fontSize="24px"
                  fontWeight="bold"
                >
                  프리미엄 토큰 권한 관리
                  <Divider my={2} w="32%" minW="200px" />
                </Box>
              </Text>

              <Text
                fontWeight="bold"
                fontSize={{ base: "16px", "2xl": "18px" }}
              >
                MintyWay에서만 누릴 수 있는 특별한 권한 기능을 사용해 보세요!
              </Text>
              <Text
                fontWeight="bold"
                fontSize={{ base: "16px", "2xl": "18px" }}
              >
                토큰 추가발행, 소각, 동결, 블랙리스트 기능을 통해 프로젝트를
                관리할 수 있습니다
              </Text>

              <Text
                as="div"
                mt={2}
                fontWeight="bold"
                fontSize="28px"
                textAlign="left"
              >
                <Box
                  as="span"
                  color="teal.400"
                  fontSize="24px"
                  fontWeight="bold"
                >
                  스마트한 런치패드
                  <Divider my={2} w="24%" minW="160px" />
                </Box>
              </Text>

              <Text
                fontWeight="bold"
                fontSize={{ base: "16px", "2xl": "18px" }}
              >
                토큰 프로젝트를 MintyWay 플랫폼에서 선보이세요!
              </Text>
              <Text
                fontWeight="bold"
                fontSize={{ base: "16px", "2xl": "18px" }}
              >
                프로젝트를 초기 투자자들에게 성공적으로 소개하고 빠르게 토큰
                세일을 시작할 수 있습니다
              </Text>
            </Flex>
          </Text>

          <Button
            background="none"
            p={0}
            _hover={{ transform: "scale(1.05)" }}
            _active={{ transform: "scale(0.95)" }}
            onMouseOver={() => setImageSrc("/token_create2.webp")}
            onMouseOut={() => setImageSrc("/token_create.webp")}
            onClick={() => navigator("/createToken")}
          >
            <Image
              src={imageSrc}
              alt="token_create"
              w="250px"
              position="relative"
            />
            <Text
              color="white"
              position="absolute"
              fontSize="30px"
              fontWeight="bold"
            >
              토큰 생성
            </Text>
          </Button>
        </Flex>
        <Flex
          justifyContent="center"
          alignItems="center"
          px={{ base: 4, xl: 12 }}
          py={8}
        >
          <Image
            src="/mintyWay/MintyWay_logo_1024x1024.webp"
            alt="coin"
            boxSize={{
              base: "200px",
              lg: "240px",
              xl: "320px",
              "2xl": "450px",
            }}
            className="animated-image"
          />
        </Flex>
      </Flex>
      <Flex
        minH="150px"
        justifyContent="center"
        alignItems="center"
        gap={4}
        p={4}
      >
        {data ? (
          <NewTokenCard newTokenList={data.items} />
        ) : (
          <StatusMessage error={error} onRetry={retry} />
        )}
      </Flex>
    </Flex>
  );
};

export default Home;
