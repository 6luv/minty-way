import {
  Button,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
} from "@chakra-ui/react";
import { FC } from "react";
import { useWorkspace } from "../hooks/useWorkspace";
import { useWorkspaceAction } from "../hooks/useWorkspaceAction";

interface ResetWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ResetWorkspaceModal: FC<ResetWorkspaceModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { reset } = useWorkspace();
  const { run, isPending } = useWorkspaceAction();

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent
        mx={3}
        bgColor="backgroundColor"
        border="3px solid"
        borderColor="teal"
      >
        <ModalHeader color="white">처음으로 되돌리기</ModalHeader>
        <ModalCloseButton color="white" />
        <ModalBody>
          <Text color="white">
            만든 토큰과 런치패드, 구독, 티켓이 모두 지워지고 처음 받은 포인트와
            샘플만 남습니다.
          </Text>
        </ModalBody>
        <ModalFooter>
          <Button
            colorScheme="red"
            mr={3}
            isLoading={isPending}
            onClick={() => run(reset, onClose)}
          >
            되돌리기
          </Button>
          <Button
            variant="ghost"
            onClick={onClose}
            bgColor="white"
            _hover={{ bgColor: "gray.300" }}
          >
            취소
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default ResetWorkspaceModal;
