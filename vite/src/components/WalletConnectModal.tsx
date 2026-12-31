import {
  Button,
  Divider,
  Flex,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Text,
} from "@chakra-ui/react";
import { FC, useState } from "react";
import {
  OwnWalletError,
  OwnWalletFailure,
  requestOwnAddress,
  sampleWallet,
  Wallet,
} from "../lib/wallet";

interface WalletConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnect: (wallet: Wallet) => void;
}

const failureMessages: Record<OwnWalletFailure, string> = {
  "no-provider":
    "브라우저에서 지갑 프로그램을 찾을 수 없습니다. 샘플 지갑으로 둘러보세요.",
  rejected:
    "주소 연결이 거절되었습니다. 다시 시도하거나 샘플 지갑으로 둘러보세요.",
  unknown:
    "지갑에 연결하지 못했습니다. 지갑 창을 확인하거나 샘플 지갑으로 둘러보세요.",
};

const WalletConnectModal: FC<WalletConnectModalProps> = ({
  isOpen,
  onClose,
  onConnect,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [failure, setFailure] = useState<OwnWalletFailure | null>(null);

  const handleClose = () => {
    setFailure(null);
    onClose();
  };

  const connect = (wallet: Wallet) => {
    onConnect(wallet);
    handleClose();
  };

  const onClickOwnWallet = async () => {
    setFailure(null);
    setLoading(true);

    try {
      connect({ kind: "own", address: await requestOwnAddress() });
    } catch (error) {
      setFailure(error instanceof OwnWalletError ? error.reason : "unknown");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg" isCentered>
      <ModalOverlay />
      <ModalContent
        bgColor="boxColor"
        border="3px solid"
        borderColor="teal"
        borderRadius="xl"
      >
        <ModalHeader color="white">지갑 연결</ModalHeader>
        <ModalCloseButton color="teal" />
        <Divider borderColor="gray.600" />
        <ModalBody py={6}>
          <Flex flexDir="column" gap={6}>
            <Flex flexDir="column" gap={2}>
              <Button
                bgColor="teal"
                _hover={{ bgColor: "teal.400" }}
                onClick={() => connect(sampleWallet)}
              >
                <Text color="white" fontWeight="bold">
                  샘플 지갑으로 둘러보기
                </Text>
              </Button>
              <Text color="gray.400" fontSize="14px">
                지갑 프로그램 없이 샘플 토큰과 런치패드를 가진 상태로
                시작합니다.
              </Text>
            </Flex>
            <Flex flexDir="column" gap={2}>
              <Button
                variant="outline"
                borderColor="teal"
                _hover={{ bgColor: "hoverColor" }}
                onClick={onClickOwnWallet}
                isLoading={loading}
              >
                <Text color="white" fontWeight="bold">
                  본인 지갑 연결
                </Text>
              </Button>
              <Text color="gray.400" fontSize="14px">
                주소만 표시하고 거래는 요청하지 않습니다.
              </Text>
            </Flex>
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
