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
import { FC, useState } from "react";
import { SocialLink, SocialLinkType } from "../api/types";
import { requestJson, sendJson } from "../api/client";
import useToastNotification from "../hooks/useToastNotification";
import { useChainAction } from "../hooks/useChainAction";
import { explainError, signSocialLinks } from "../lib/sepolia";
import { isHttpsUrl } from "../utils/isHttpsUrl";

const MAX_URL_LENGTH = 300;

interface SocialLinkEditModalProps {
  onClose: () => void;
  tokenAddress: string;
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
  onClose,
  tokenAddress,
  links,
}) => {
  const [draft, setDraft] = useState(() => toDraft(links));
  const { showToast } = useToastNotification();
  const { runTask, notify, isPending } = useChainAction();

  const handleSaveSocialLinks = async () => {
    const socialLinks = Object.entries(draft)
      .map(([type, url]) => ({ type: type as SocialLinkType, url: url.trim() }))
      .filter(({ url }) => url);

    if (
      socialLinks.some(
        ({ url }) => !isHttpsUrl(url) || url.length > MAX_URL_LENGTH
      )
    ) {
      showToast(
        `링크는 https://로 시작하는 ${MAX_URL_LENGTH}자 이하의 주소여야 합니다.`,
        "",
        "error"
      );
      return;
    }

    await runTask(async (account) => {
      try {
        notify("loading", "지갑에서 서명해 주세요. 가스비는 들지 않습니다.");
        const body = await signSocialLinks(account, tokenAddress, socialLinks);
        await requestJson(
          `/api/tokens/${tokenAddress}/social-links`,
          sendJson("PUT", body)
        );
      } catch (error) {
        notify("error", "링크를 바꾸지 못했습니다.", {
          reason: explainError(error),
        });
        return;
      }
      notify("success", "소셜 링크를 바꿨습니다.");
      onClose();
    });
  };

  return (
    <Modal isOpen onClose={onClose} size="5xl" isCentered>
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
            isLoading={isPending}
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
