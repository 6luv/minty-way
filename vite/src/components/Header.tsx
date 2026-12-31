import { Box, Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC, useState } from "react";
import HeaderMenu from "./HeaderMenu";
import { TbZoom } from "react-icons/tb";
import { truncateAddress } from "../utils/formatting";
import { useNavigate } from "react-router-dom";
import SearchNav from "./SearchNav";
import { SAMPLE_WALLET_POINTS, Wallet } from "../lib/wallet";

interface HeaderProps {
  wallet: Wallet | null;
  setWallet: (wallet: Wallet | null) => void;
  openWalletModal: () => void;
}

// TODO(US2): 상단 검색을 API에 연결한다.
const tokens: IToken[] = [];

const Header: FC<HeaderProps> = ({ wallet, setWallet, openWalletModal }) => {
  const navigator = useNavigate();
  const [filteredData, setFilteredData] = useState<IToken[] | null>([]);

  const onClickToken = (token: IToken) => {
    navigator(`/token/${token.tokenInfo.token_address}`, { state: token });
  };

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
      zIndex={2}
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
        <SearchNav
          setFilteredData={setFilteredData}
          tokens={tokens}
          width="400px"
          placeholder="검색"
        />
        <Flex position="absolute" top={2} right={2}>
          <TbZoom color="teal" size="24px" />
        </Flex>
        {filteredData?.map((v, i) => (
          <Flex
            rounded="md"
            border="2px solid teal"
            _hover={{ bg: "hoverColor" }}
            width="640px"
            h="70px"
            bgColor="gray.900"
            position="absolute"
            right={-60}
            top={-3 + (i + 1) * 60}
            cursor="pointer"
            onClick={() => {
              onClickToken(v);
              setFilteredData(null);
            }}
          >
            <Image
              src={v.tokenInfo?.logo ? v.tokenInfo.logo : "/coin.png"}
              alt="coin"
              w="26px"
              h="26px"
              m={4}
              borderRadius="full"
            />
            <Box
              display="flex"
              flexDir="column"
              w="100%"
              key={i}
              color="white"
              fontSize="20px"
            >
              <Text>{v.tokenInfo.name}</Text>
              <Text>{v.tokenInfo.token_address}</Text>
            </Box>
          </Flex>
        ))}
      </Flex>
      <Flex alignItems="center" gap={4}>
        <Text
          color="teal.200"
          fontSize="14px"
          border="1px solid"
          borderColor="teal"
          borderRadius="md"
          px={2}
          py={1}
          whiteSpace="nowrap"
        >
          샘플 데이터 데모
        </Text>
        {wallet ? (
          <Flex alignItems="center" gap={4}>
            {wallet.kind === "sample" && (
              <Text
                color="#ffd700"
                fontWeight="bold"
                fontSize="18px"
                whiteSpace="nowrap"
              >
                {SAMPLE_WALLET_POINTS.toLocaleString()} 포인트
              </Text>
            )}
            <Text color="white" fontSize="14px" whiteSpace="nowrap">
              {wallet.kind === "sample" ? "샘플 지갑" : "본인 지갑"}
            </Text>
            <HeaderMenu
              text={truncateAddress(wallet.address)}
              menuItem={["마이페이지", "로그아웃"]}
              onLogout={() => setWallet(null)}
            />
          </Flex>
        ) : (
          <Button
            p={0}
            bgColor="teal"
            w="170px"
            _hover={{ bgColor: "teal.400" }}
            onClick={openWalletModal}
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
