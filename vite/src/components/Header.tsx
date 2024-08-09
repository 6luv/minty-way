import { Button, Flex, Input, Text } from "@chakra-ui/react";
import { Dispatch, FC, SetStateAction, useEffect } from "react";
import HeaderNav from "./HeaderNav";
import { JsonRpcSigner, ethers } from "ethers";

// const headerNavLinks = [
//   {
//     name: "토큰 생성",
//     menu: false,
//     path: "",
//   },
//   {
//     name: "토큰 관리",
//     menu: true,
//     menuItem: ["Mint / Burn", "권한 관리"],
//   },
//   {
//     name: "다중 전송",
//     menu: false,
//     path: "",
//   },
//   {
//     name: "프리세일",
//     menu: false,
//     path: "",
//   },
// ];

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
      right={0}
      w="full"
      h={16}
      justifyContent="space-between"
      alignItems="center"
      fontWeight="bold"
      bgColor="white"
      borderBottomColor="dark-gray"
      borderBottomWidth="2px"
      px={4}
    >
      <Flex gap={2}>
        <Text w={220} fontSize="20px" textAlign="center" alignSelf="center">
          Minty Way
        </Text>
        <Input
          bgColor="white"
          placeholder="검색"
          size="md"
          w={360}
          _focus={{ borderColor: "gray.800" }}
        />
      </Flex>
      <Flex>
        {/* {headerNavLinks.map((v, i) => {
          return v.menu ? (
            <HeaderNav key={i} text={v.name} menuItem={v.menuItem} />
          ) : (
            <Button key={i} variant="ghost" className="styled-button">
              <Text className="styled-text">{v.name}</Text>
            </Button>
          );
        })} */}
        <Button
          mr={2}
          p={0}
          variant="ghost"
          className="styled-button"
          onClick={onClickMetamaskLogin}
        >
          {signer ? (
            <HeaderNav
              text={`${signer.address.substring(
                0,
                5
              )}...${signer.address.substring(signer.address.length - 4)}`}
              menuItem={["마이페이지", "로그아웃"]}
            />
          ) : (
            <Text className="styled-text">지갑 연결</Text>
          )}
        </Button>
      </Flex>
    </Flex>
  );
};

export default Header;
