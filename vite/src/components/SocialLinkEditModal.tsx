import {
  Button,
  Divider,
  Flex,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Text,
} from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import { SocialLink, SocialLinkType } from "../api/types";
import useDemoNotice from "../hooks/useDemoNotice";

interface SocialLinkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  links: SocialLink[];
}

/** 등록하지 않은 링크는 빈칸으로 채운다. */
const toDraft = (links: SocialLink[]) => {
  const draft: Record<SocialLinkType, string> = {
    website: "",
    whitepaper: "",
    github: "",
    x: "",
    telegram: "",
    discord: "",
  };
  links.forEach(({ type, url }) => (draft[type] = url));
  return draft;
};

const SocialLinkEditModal: FC<SocialLinkEditModalProps> = ({
  isOpen,
  onClose,
  links,
}) => {
  const [draft, setDraft] = useState(() => toDraft(links));
  const showDemoNotice = useDemoNotice();

  useEffect(() => {
    if (isOpen) setDraft(toDraft(links));
  }, [isOpen, links]);

  const handleSaveSocialLinks = () => {
    showDemoNotice();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="5xl" isCentered>
      <ModalOverlay />
      <ModalContent
        mx={3}
        bgColor="boxColor"
        border="3px solid"
        borderColor="teal"
        borderRadius="xl"
      >
        <Flex flexDir="column">
          <ModalHeader fontSize="32px" color="white" textAlign="center">
            소셜 링크
          </ModalHeader>
          <ModalCloseButton mt={4} mr={2} color="teal" fontSize="28px" />
        </Flex>
        <Divider mb={4} borderColor="gray.600" />
        <ModalBody>
          <Flex
            flexDir="column"
            gap={4}
            justifyContent="center"
            alignItems="center"
          >
            <Flex flexDir="column" color="white" p={4} w="100%">
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  깃허브 주소
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="깃허브 주소"
                value={draft.github}
                onChange={(e) => setDraft({ ...draft, github: e.target.value })}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="100%">
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  X 주소
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="X 주소"
                value={draft.x}
                onChange={(e) => setDraft({ ...draft, x: e.target.value })}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="100%">
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  텔레그램 주소
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="텔레그램 주소"
                value={draft.telegram}
                onChange={(e) =>
                  setDraft({ ...draft, telegram: e.target.value })
                }
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="100%">
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  디스코드 주소
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="디스코드 주소"
                h="50px"
                value={draft.discord}
                onChange={(e) =>
                  setDraft({ ...draft, discord: e.target.value })
                }
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="100%">
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  백서 주소
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="백서 주소"
                h="50px"
                value={draft.whitepaper}
                onChange={(e) =>
                  setDraft({ ...draft, whitepaper: e.target.value })
                }
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="100%">
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  웹사이트 주소
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="웹 사이트 주소"
                h="50px"
                value={draft.website}
                onChange={(e) =>
                  setDraft({ ...draft, website: e.target.value })
                }
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
        </ModalBody>
        <Flex my={4} justifyContent="center">
          <Button
            bgColor="teal"
            _hover={{ bgColor: "teal.400" }}
            w="92%"
            onClick={handleSaveSocialLinks}
          >
            <Text color="white" fontSize="20px" fontWeight="bold">
              저장
            </Text>
          </Button>
        </Flex>
      </ModalContent>
    </Modal>
  );
};

export default SocialLinkEditModal;
