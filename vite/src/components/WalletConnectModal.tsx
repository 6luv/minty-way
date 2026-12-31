import {
  Button,
  Divider,
  Flex,
  Link,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Text,
} from "@chakra-ui/react";
import { FC, useState } from "react";
import { FAUCET_URL } from "../lib/sepolia";
import { requestWallet, Wallet, WalletError, WalletFailure } from "../lib/wallet";

interface WalletConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnect: (wallet: Wallet) => void;
}

const failureMessages: Record<WalletFailure, string> = {
  "no-provider":
    "브라우저에서 지갑 프로그램을 찾을 수 없습니다. MetaMask를 설치한 뒤 다시 열어 주세요.",
  rejected: "지갑에서 연결을 취소했습니다.",
  unknown: "지갑에 연결하지 못했습니다. 지갑 창을 확인해 주세요.",
};

const WalletConnectModal: FC<WalletConnectModalProps> = ({
  isOpen,
  onClose,
  onConnect,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [failure, setFailure] = useState<WalletFailure | null>(null);

  const handleClose = () => {
    setFailure(null);
    onClose();
  };

  const onClickConnect = async () => {
    setFailure(null);
    setLoading(true);
    try {
      onConnect(await requestWallet());
      handleClose();
    } catch (error) {
      setFailure(error instanceof WalletError ? error.reason : "unknown");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg" isCentered>
      <ModalOverlay />
      <ModalContent
        mx={3}
        bgColor="boxColor"
        border="3px solid"
        borderColor="teal"
        borderRadius="xl"
      >
        <ModalHeader color="white">지갑 연결</ModalHeader>
        <ModalCloseButton color="teal" />
        <Divider borderColor="gray.600" />
        <ModalBody py={6}>
          <Flex flexDir="column" gap={4}>
            <Button
              bgColor="teal"
              _hover={{ bgColor: "teal.400" }}
              onClick={onClickConnect}
              isLoading={loading}
            >
              <Text color="white" fontWeight="bold">
                본인 지갑 연결
              </Text>
            </Button>
            <Text color="gray.400" fontSize="14px">
              Sepolia 테스트넷에서만 거래합니다. 가스비로 쓸 테스트 ETH는{" "}
              <Link
                href={FAUCET_URL}
                isExternal
                color="teal.200"
                textDecor="underline"
              >
                무료로 받을 수 있습니다.
              </Link>
            </Text>
            {failure && (
              <Text role="alert" color="red.300" fontWeight="bold">
                {failureMessages[failure]}
              </Text>
            )}
          </Flex>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};

export default WalletConnectModal;
