import { Button, Flex, Text } from "@chakra-ui/react";
import { FC } from "react";
import HeaderMenu from "./HeaderMenu";
import { truncateAddress } from "../utils/formatting";
import { useNavigate } from "react-router-dom";
import SearchNav from "./SearchNav";
import { SAMPLE_WALLET_POINTS, Wallet } from "../lib/wallet";

interface HeaderProps {
  wallet: Wallet | null;
  setWallet: (wallet: Wallet | null) => void;
  openWalletModal: () => void;
}

const Header: FC<HeaderProps> = ({ wallet, setWallet, openWalletModal }) => {
  const navigator = useNavigate();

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
        <SearchNav />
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
