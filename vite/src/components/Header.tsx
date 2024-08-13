import { Button, Flex, Input, Text } from "@chakra-ui/react";
import { Dispatch, FC, SetStateAction, useEffect } from "react";
import HeaderNav from "./HeaderNav";
import { JsonRpcSigner, ethers } from "ethers";
import { TbZoom } from "react-icons/tb";

interface HeaderProps {
  signer: JsonRpcSigner | null;
  setSigner: Dispatch<SetStateAction<JsonRpcSigner | null>>;
}

const Header: FC<HeaderProps> = ({ signer, setSigner }) => {
  const getSigner = async () => {
    if (!window.ethereum) return;

    const provider = new ethers.BrowserProvider(window.ethereum);
    setSigner(await provider.getSigner());
  };

  const onClickMetamaskLogin = async () => {
    try {
      getSigner();
      localStorage.setItem("isLogin", "true");
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    const localIsLogin = localStorage.getItem("isLogin");
    if (localIsLogin === "true") {
      getSigner();
    }
  }, []);

  return (
    <Flex
      position="fixed"
      top={0}
      left={0}
      w="full"
      h={16}
      justifyContent="space-between"
      alignItems="center"
      fontWeight="bold"
      bgColor="gray.800"
      borderBottomColor="white"
      borderBottomWidth="2px"
      position="fixed"
      top={0}
      left={0}
      w="full"
      px={4}
    >
      <Flex gap={2} position="relative">
        <Text
          w={220}
          fontSize="20px"
          textAlign="center"
          alignSelf="center"
          color="white"
        >
          Minty Way
        </Text>
        <Input
          bgColor="gray.700"
          placeholder="검색"
          size="md"
          color="white"
          fontWeight="bold"
          fontSize="18px"
          w={360}
          borderColor="gray.700"
          _focus={{ bgColor: "gray.600", borderColor: "teal" }}
        />
        <Flex position="absolute" top={2} right={2}>
          <TbZoom color="teal" size="24px" />
        </Flex>
      </Flex>
      <Flex>
        {signer ? (
          <HeaderNav
            text={`${signer.address.substring(
              0,
              5
            )}...${signer.address.substring(signer.address.length - 4)}`}
            menuItem={["마이페이지", "로그아웃"]}
          />
        ) : (
          <Button
            mr={2}
            p={0}
            bgColor="teal"
            w="170px"
            _hover={{ bgColor: "teal.400" }}
            onClick={onClickMetamaskLogin}
          >
            <Text className="styled-text" color="white">
              지갑 연결
            </Text>
          </Button>
        )}
      </Flex>
    </Flex>
  );
};

export default Header;
