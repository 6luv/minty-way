import { Button, Flex, Text, useDisclosure } from "@chakra-ui/react";
import { FC } from "react";
import HeaderMenu from "./HeaderMenu";
import { truncateAddress } from "../utils/formatting";
import { useNavigate } from "react-router-dom";
import SearchNav from "./SearchNav";
import { Wallet } from "../lib/wallet";
import { useWorkspace } from "../hooks/useWorkspace";
import ResetWorkspaceModal from "./ResetWorkspaceModal";

interface HeaderProps {
  wallet: Wallet | null;
  setWallet: (wallet: Wallet | null) => void;
  openWalletModal: () => void;
}

const Header: FC<HeaderProps> = ({ wallet, setWallet, openWalletModal }) => {
  const navigator = useNavigate();
  const { points } = useWorkspace();
  const { isOpen, onOpen, onClose } = useDisclosure();

  return (
    <Flex
      as="header"
      position={{ lg: "sticky" }}
      top={0}
      w="full"
      minH="64px"
      flexWrap={{ base: "wrap", lg: "nowrap" }}
      justifyContent="space-between"
      alignItems="center"
      fontWeight="bold"
      bgColor="gray.800"
      borderBottomColor="white"
      borderBottomWidth="2px"
      px={{ base: 3, lg: 4 }}
      py={{ base: 3, lg: 0 }}
      gap={3}
      zIndex={2}
    >
      <Flex gap={2} flex={1} minW={{ base: "full", md: 0 }}>
        <Button
          bgColor="backgroundColor"
          w={{ base: "auto", lg: "160px", xl: "192px", "2xl": "220px" }}
          px={{ base: 2, lg: 4 }}
          flexShrink={0}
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
      <Flex
        alignItems="center"
        justifyContent={{ base: "space-between", md: "flex-end" }}
        gap={{ base: 2, xl: 4 }}
        w={{ base: "full", md: "auto" }}
      >
        <Text
          color="teal.200"
          fontSize={{ base: "12px", md: "14px" }}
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
          <Flex alignItems="center" gap={{ base: 2, xl: 4 }}>
            {wallet.kind === "sample" && points !== null && (
              <Text
                color="#ffd700"
                fontWeight="bold"
                fontSize={{ base: "14px", xl: "18px" }}
                whiteSpace="nowrap"
              >
                {points.toLocaleString()} 포인트
              </Text>
            )}
            <Text
              display={{ base: "none", md: "block" }}
              color="white"
              fontSize="14px"
              whiteSpace="nowrap"
            >
              {wallet.kind === "sample" ? "샘플 지갑" : "본인 지갑"}
            </Text>
            <HeaderMenu
              text={truncateAddress(wallet.address)}
              onReset={wallet.kind === "sample" ? onOpen : undefined}
              onLogout={() => setWallet(null)}
            />
          </Flex>
        ) : (
          <Button
            p={0}
            bgColor="teal"
            w={{ base: "120px", xl: "170px" }}
            _hover={{ bgColor: "teal.400" }}
            onClick={openWalletModal}
          >
            <Text color="white" fontWeight="bold">
              지갑 연결
            </Text>
          </Button>
        )}
      </Flex>
      <ResetWorkspaceModal isOpen={isOpen} onClose={onClose} />
    </Flex>
  );
};

export default Header;
