import { Box, Button, Flex, Image, Text } from "@chakra-ui/react";
import { Dispatch, FC, SetStateAction, useEffect, useState } from "react";
import HeaderMenu from "./HeaderMenu";
import { JsonRpcSigner, ethers } from "ethers";
import { TbZoom } from "react-icons/tb";
import { truncateAddress } from "../utils/formatting";
import { useNavigate } from "react-router-dom";
import SearchNav from "./SearchNav";
import { getWalletTokens, startMoralis } from "../lib/moralis";


interface HeaderProps {
  signer: JsonRpcSigner | null;
  setSigner: Dispatch<SetStateAction<JsonRpcSigner | null>>;
  point: number;
}

const Header: FC<HeaderProps> = ({ signer, setSigner, point }) => {
  const navigator = useNavigate();
  const [loading, setLoading] = useState<boolean>(true);
  const [filteredData, setFilteredData] = useState<IMyToken[] | null>([]);
  const [tokens, setTokens] = useState<IMyToken[]>([]);

  const getSigner = async () => {
    if (!window.ethereum) return;

    const provider = new ethers.BrowserProvider(window.ethereum);
    setSigner(await provider.getSigner());
  };

  const onClickToken = (token: IMyToken) => {
    navigator(`/token/${token.token_address}`, { state: token });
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
    } else {
      localStorage.removeItem("isLogin");
    }
  }, []);

  useEffect(() => {
    const fetchTokens = async () => {
      if (signer?.address) {
        try {
          setLoading(true);
          await startMoralis();
          const tokens = await getWalletTokens(signer.address);
          setTokens(tokens);
        } catch (error) {
          console.error(error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchTokens();
  }, [signer]);

  useEffect(() => {console.log(tokens)},[tokens])
  useEffect(() => {console.log(filteredData)},[filteredData])



  return (
    <Flex
      position="fixed"
      top={0}
      left={0}
      w="full"
      h="6vh"
      justifyContent="space-between"
      alignItems="center"
      fontWeight="bold"
      bgColor="gray.800"
      borderBottomColor="white"
      borderBottomWidth="2px"
      px={4}
    >
      <Flex gap={2} position="relative">
        <Button
          bgColor="backgroundColor"
          w={220}
          fontSize="20px"
          textAlign="center"
          alignSelf="center"
          color="white"
          fontWeight="bold"
          _hover={{ bgColor: "backgroundColor" }}
          onClick={() => navigator("/")}
        >
          Minty Way
        </Button>
        <SearchNav setFilteredData={setFilteredData} tokens={tokens} width="400px" placeholder="검색"/>
        <Flex position="absolute" top={2} right={2}>
          <TbZoom color="teal" size="24px" />
        </Flex>
        {filteredData?.map((v,i) => (
          <Flex width="400px" position="absolute" right={0} top={14 + (i+1) * 40} cursor="pointer" onClick={() => {onClickToken(v);setFilteredData(null);}}>
            <Image src={v.logo} alt="coin" w="70px" m={4} borderRadius="full"/>
            <Box w="100%" key={i} color="white" bgColor="gray.700" fontSize="24px" >{v.name}</Box>
          </Flex>
        ))}
        
        
      </Flex>
      <Flex>
        {signer ? (
          <Flex alignItems="center" gap={4}>
            <Text color="#ffd700" fontWeight="bold" fontSize="18px">
              {point} 포인트
            </Text>
            <HeaderMenu
              text={truncateAddress(signer.address)}
              menuItem={["마이페이지", "로그아웃"]}
              setSigner={setSigner}
            />
          </Flex>
        ) : (
          <Button
            p={0}
            bgColor="teal"
            w="170px"
            _hover={{ bgColor: "teal.400" }}
            onClick={onClickMetamaskLogin}
          >
            <Text color="white" fontWeight="bold">
              지갑 연결
            </Text>
          </Button>
        )}
      </Flex>
    </Flex>
  );
};

export default Header;
