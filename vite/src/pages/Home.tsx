import { Box, Button, Divider, Flex, Image, Text } from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import NewTokenCard from "../components/NewTokenCard";
import { useNavigate, useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";

const Home: FC = () => {
  const [imageSrc, setImageSrc] = useState("../public/token_create.webp");
  const { newTokenList, setNewTokenList } = useOutletContext<OutletContext>();
  const navigator = useNavigate();

  useEffect(() => {
    const fetchNewTokenList = async () => {
      try {
        const storedNewTokenList = JSON.parse(
          localStorage.getItem("newTokens") || "[]"
        );
        console.log("newTokens: ", storedNewTokenList);

        setNewTokenList(storedNewTokenList);
      } catch (error) {
        console.error(error);
      }
    };

    fetchNewTokenList();
  }, [setNewTokenList]);

  return (
    <Flex w="100%" h="94vh" flexDir="column" bgColor="backgroundColor">
      <Flex
        flexGrow={0.8}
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
            alignSelf="center"
            width="800px"
            mb={12}
            color="white"
            fontWeight="bold"
            fontSize="20px"
          >
            <Text
              textAlign="center"
              fontSize="96px"
              fontWeight="bold"
              mb={8}
              color="white"
            >
              Minty Way
            </Text>
            <Flex flexDir="column" ml={24}>
              <Text fontWeight="bold" fontSize="24px" textAlign="left">
                <Box
                  as="span"
                  color="teal.400"
                  fontSize="24px"
                  fontWeight="bold"
                >
                  클릭 한번으로 토큰 생성
                  <Divider my={2} w="32%" />
                </Box>
              </Text>

              <Text fontWeight="bold" fontSize="18px">
                손쉽게 ERC20 토큰을 생성하세요!
              </Text>
              <Text fontWeight="bold" fontSize="18px">
                스마트 계약을 통해 맞춤형 코인을 생성하고 블록체인 네트워크에
                배포할 수 있습니다
              </Text>

              <Text mt={2} fontWeight="bold" fontSize="28px" textAlign="left">
                <Box
                  as="span"
                  color="teal.400"
                  fontSize="24px"
                  fontWeight="bold"
                >
                  프리미엄 토큰 권한 관리
                  <Divider my={2} w="32%" />
                </Box>
              </Text>

              <Text fontWeight="bold" fontSize="18px">
                MintyWay에서만 누릴 수 있는 특별한 권한 기능을 사용해 보세요!
              </Text>
              <Text fontWeight="bold" fontSize="18px">
                토큰 추가발행, 소각, 동결, 블랙리스트 기능을 통해 프로젝트를
                관리할 수 있습니다
              </Text>

              <Text mt={2} fontWeight="bold" fontSize="28px" textAlign="left">
                <Box
                  as="span"
                  color="teal.400"
                  fontSize="24px"
                  fontWeight="bold"
                >
                  스마트한 런치패드
                  <Divider my={2} w="24%" />
                </Box>
              </Text>

              <Text fontWeight="bold" fontSize="18px">
                토큰 프로젝트를 MintyWay 플랫폼에서 선보이세요!
              </Text>
              <Text fontWeight="bold" fontSize="18px">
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
            onMouseOver={() => setImageSrc("../public/token_create2.webp")}
            onMouseOut={() => setImageSrc("../public/token_create.webp")}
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
        <Flex flexGrow={0.3} justifyContent="center" alignItems="center">
          <Image
            src="/mintyWay/MintyWay_logo_1024x1024.webp"
            alt="coin"
            width="450px"
            height="450px"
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
        <NewTokenCard newTokenList={newTokenList} />
      </Flex>
    </Flex>
  );
};

export default Home;
