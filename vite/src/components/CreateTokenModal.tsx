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
import { FC, useState, useEffect } from "react";
import templateData from "../data/templateData.json";
import { useOutletContext } from "react-router-dom";
import { OutletContext } from "./Layout";
import useToastNotification from "../hooks/useToastNotification";
import { getCreateTokenContract } from "../scripts/createTokenContract";
import { getBalance } from "../scripts/erc20Contract";
import { JsonRpcSigner } from "ethers";

interface CreateTokenModalProps {
  signer: JsonRpcSigner | null;
  isOpen: boolean;
  onClose: () => void;
  templateIndex: number;
}

const CreateTokenModal: FC<CreateTokenModalProps> = ({
  signer,
  isOpen,
  onClose,
  templateIndex,
}) => {
  const [name, setName] = useState<string>("");
  const [symbol, setSymbol] = useState<string>("");
  const [initialSupply, setInitialSupply] = useState<number>(0);
  // const [totalSupply, setTotalSupply] = useState<number>(0);
  const { newTokenList, setNewTokenList } = useOutletContext<OutletContext>();
  const [tokenOwner, setTokenOwner] = useState<string | undefined>(
    signer?.address
  );
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [selectedFileName, setSelectedFileName] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const { showToast } = useToastNotification();

  // useEffect(() => {
  //   if (templateIndex === 0) {
  //     setTotalSupply(initialSupply);
  //   }
  // }, [initialSupply, templateIndex]);

  useEffect(() => {
    handleClose();
  }, [signer]);

  const handleClose = () => {
    setSelectedImage("");
    setSelectedFileName("");
    setName("");
    setSymbol("");
    setInitialSupply(0);
    // setTotalSupply(0);
    setTokenOwner(signer?.address);
    onClose();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const imageUrl = reader.result;
        setSelectedImage(imageUrl!.toString());
        setSelectedFileName(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTokenCreation = (
    newToken: ICreateToken,
    newTokenAddress: string,
    balance: number,
    permissions: IPermissions
  ) => {
    const token: INewToken = {
      balance,
      decimals: 18,
      logo: newToken.image as string,
      name: newToken.name,
      percentage_relative_to_total_supply:
        (balance / newToken.initialSupply) * 100,
      possible_spam: false,
      symbol: newToken.symbol,
      thumbnail: newToken.image as string,
      token_address: newTokenAddress,
      total_supply: newToken.initialSupply,
      total_supply_formatted: (
        Number(newToken.initialSupply) / Math.pow(10, 18)
      ).toFixed(18),
      verified_contract: false,
    };

    const createToken: IToken = {
      tokenInfo: token,
      templateIndex,
      permissions,
    };

    const storedNewTokenList = JSON.parse(
      localStorage.getItem("newTokens") || "[]"
    );

    const updateNewTokenList = [...storedNewTokenList, createToken];
    localStorage.setItem("newTokens", JSON.stringify(updateNewTokenList));

    setNewTokenList([...newTokenList, createToken]);
  };

  const onClickCreateToken = async () => {
    if (!signer) return;
    setLoading(true);

    if (
      !selectedImage ||
      !name ||
      !symbol ||
      initialSupply < 0 ||
      // totalSupply < 0 ||
      !tokenOwner
    ) {
      showToast("모든 필드를 올바르게 입력해 주세요.", "", "error");
      setLoading(false);
      return;
    }

    const newToken: ICreateToken = {
      name,
      symbol,
      image: selectedImage,
      initialSupply,
      // totalSupply,
      tokenOwner,
    };

    try {
      const { newTokenAddress, permissions } = await getCreateTokenContract(
        signer,
        newToken,
        templateIndex
      );

      if (newTokenAddress) {
        const balance = await getBalance(newTokenAddress, signer);

        handleTokenCreation(
          newToken,
          newTokenAddress.toLocaleLowerCase()!,
          Number(balance),
          permissions
        );
        showToast(
          `${templateData[templateIndex].template} 생성이 완료되었습니다.`,
          "",
          "success"
        );
        onClose();
      } else {
        showToast(
          `${templateData[templateIndex].template} 생성이 실패했습니다.`,
          "다시 시도해 주세요.",
          "error"
        );
      }
    } catch (error) {
      console.error(error);
      showToast(
        `${templateData[templateIndex].template} 생성이 실패했습니다.`,
        "다시 시도해 주세요.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="6xl" isCentered>
      <ModalOverlay />
      <ModalContent
        bgColor="boxColor"
        border="3px solid"
        borderColor="teal"
        borderRadius="xl"
      >
        <Flex flexDir="column">
          <ModalHeader fontSize="32px" color="white" textAlign="center">
            {templateData[templateIndex].template}
          </ModalHeader>
          <ModalCloseButton mt={4} mr={2} color="teal" fontSize="28px" />
        </Flex>
        <Divider mb={4} borderColor="gray.600" />
        <ModalBody>
          <Flex flexDir="column" gap={4}>
            <Flex justifyContent="center" gap={2}>
              <Flex flexDir="column" color="white" p={4} w="25%">
                <Flex h="40px" justifyContent="start" alignItems="center">
                  <Text fontWeight="bold" fontSize="20px">
                    토큰 이름
                  </Text>
                </Flex>
                <Input
                  fontSize="24px"
                  fontWeight="bold"
                  placeholder="토큰 이름"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  h="50px"
                  _focus={{
                    bgColor: "gray.700",
                    borderColor: "teal",
                    boxShadow: "none",
                  }}
                />
              </Flex>
              <Flex flexDir="column" color="white" p={4} w="25%">
                <Flex
                  w="45%"
                  h="40px"
                  justifyContent="start"
                  alignItems="center"
                  borderRadius="md"
                >
                  <Text fontWeight="bold" fontSize="20px">
                    토큰 심볼
                  </Text>
                </Flex>
                <Input
                  fontSize="24px"
                  fontWeight="bold"
                  placeholder="토큰 심볼"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  h="50px"
                  _focus={{
                    bgColor: "gray.700",
                    borderColor: "teal",
                    boxShadow: "none",
                  }}
                />
              </Flex>
              <Flex flexDir="column" color="white" p={4} w="34%">
                <Flex
                  w="45%"
                  h="40px"
                  justifyContent="start"
                  alignItems="center"
                  borderRadius="md"
                >
                  <Text fontWeight="bold" fontSize="20px">
                    토큰 로고
                  </Text>
                </Flex>
                <Button
                  as="label"
                  htmlFor="file-upload"
                  bgColor="backgroundColor"
                  color="white"
                  p={4}
                  borderRadius="md"
                  textAlign="center"
                  h="50px"
                  border="2px solid"
                  borderColor="gray.300"
                  _hover={{ bgColor: "gray.600" }}
                >
                  <Text fontSize="20px" fontWeight="bold">
                    {selectedFileName || "파일 선택"}
                  </Text>
                  <Input
                    id="file-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    display="none"
                  />
                </Button>
              </Flex>
            </Flex>
            <Flex justifyContent="center" gap={8}>
              <Flex flexDir="column" p={4} w="85%">
                <Flex flexDir="column" alignItems="start" mb={2} gap={1}>
                  <Text fontWeight="bold" fontSize="20px" color="white">
                    초기 토큰 발행량
                  </Text>
                  <Text fontWeight="bold" fontSize="16px" color="gray.400">
                    프로젝트가 시작될 떄 처음으로 발행되는 토큰의 양
                  </Text>
                </Flex>
                <Input
                  fontSize="24px"
                  fontWeight="bold"
                  placeholder="토큰 초기 발행량"
                  h="50px"
                  color="white"
                  onChange={(e) => {
                    setInitialSupply(Number(e.target.value));
                    // if (templateIndex === 0) {
                    //   setTotalSupply(Number(e.target.value));
                    // }
                  }}
                  _focus={{
                    bgColor: "gray.700",
                    borderColor: "teal",
                    boxShadow: "none",
                  }}
                />
              </Flex>
            </Flex>
            <Flex justifyContent="center" gap={8}>
              <Flex flexDir="column" p={4} w="85%">
                <Flex flexDir="column" alignItems="start" mb={2} gap={1}>
                  <Text fontWeight="bold" fontSize="20px" color="white">
                    최대 토큰 발행량
                  </Text>
                  <Text fontWeight="bold" fontSize="16px" color="gray.400">
                    프로젝트에서 발행할 수 있는 모든 토큰의 총량
                  </Text>
                </Flex>
                <Input
                  fontSize="24px"
                  fontWeight="bold"
                  placeholder="최대 토큰 발행량"
                  h="50px"
                  color="white"
                  value={
                    initialSupply === 0 ? "" : initialSupply
                    // totalSupply === 0
                    //   ? templateIndex === 0
                    //     ? ""
                    //     : "제한 없음"
                    //   : totalSupply
                  }
                  onChange={() => {
                    initialSupply;
                    // if (templateIndex !== 0) {
                    //   setTotalSupply(Number(e.target.value));
                    // }
                  }}
                  isDisabled={true}
                  _focus={{
                    bgColor: "gray.700",
                    borderColor: "teal",
                    boxShadow: "none",
                  }}
                />
              </Flex>
            </Flex>
            <Flex justifyContent="center" gap={8}>
              <Flex flexDir="column" p={4} w="85%">
                <Flex flexDir="column" alignItems="start" mb={2} gap={1}>
                  <Text fontWeight="bold" fontSize="20px" color="white">
                    토큰 소유자
                  </Text>
                  <Text fontWeight="bold" fontSize="16px" color="gray.400">
                    토큰 소유자 지갑 주소
                  </Text>
                </Flex>
                <Input
                  fontSize="24px"
                  fontWeight="bold"
                  h="50px"
                  color="white"
                  value={tokenOwner}
                  placeholder="Owner 주소"
                  onChange={(e) => setTokenOwner(e.target.value)}
                  isDisabled={templateIndex === 0}
                  _focus={{
                    bgColor: "gray.700",
                    borderColor: "teal",
                    boxShadow: "none",
                  }}
                />
              </Flex>
            </Flex>
            {templateIndex !== 0 && (
              <Flex justifyContent="center" gap={8}>
                <Flex p={4} w="85%">
                  <Flex
                    flexDir="column"
                    alignItems="start"
                    mb={2}
                    gap={1}
                    w="50%"
                  >
                    <Text fontWeight="bold" fontSize="20px" color="white">
                      추가 발행
                    </Text>
                    <Text fontWeight="bold" fontSize="16px" color="gray.400">
                      토큰을 추가 발행할 수 있는 기능
                    </Text>
                  </Flex>
                  <Flex
                    flexDir="column"
                    alignItems="start"
                    mb={2}
                    gap={1}
                    w="50%"
                  >
                    <Text fontWeight="bold" fontSize="20px" color="white">
                      토큰 소각
                    </Text>
                    <Text fontWeight="bold" fontSize="16px" color="gray.400">
                      토큰을 소각할 수 있는 기능
                    </Text>
                  </Flex>
                </Flex>
              </Flex>
            )}
            {templateIndex === 2 && (
              <Flex justifyContent="center" gap={8}>
                <Flex p={4} w="85%">
                  <Flex
                    flexDir="column"
                    alignItems="start"
                    mb={2}
                    gap={1}
                    w="40%"
                  >
                    <Text fontWeight="bold" fontSize="20px" color="white">
                      동결
                    </Text>
                    <Text fontWeight="bold" fontSize="16px" color="gray.400">
                      특정 지갑 주소의 토큰 전송 기능을 제한
                    </Text>
                  </Flex>
                  <Flex
                    flexDir="column"
                    alignItems="start"
                    mb={2}
                    gap={1}
                    w="40%"
                  >
                    <Text fontWeight="bold" fontSize="20px" color="white">
                      블랙리스트
                    </Text>
                    <Text fontWeight="bold" fontSize="16px" color="gray.400">
                      특정 지갑 주소의 토큰 전송/수령 기능을 제한
                    </Text>
                  </Flex>
                  <Flex
                    flexDir="column"
                    alignItems="start"
                    mb={2}
                    gap={1}
                    w="40%"
                  >
                    <Text fontWeight="bold" fontSize="20px" color="white">
                      토큰 복구
                    </Text>
                    <Text fontWeight="bold" fontSize="16px" color="gray.400">
                      잘못 전송된 토큰을 복구할 수 있는 기능
                    </Text>
                  </Flex>
                </Flex>
              </Flex>
            )}
          </Flex>

          <Flex my={4} justifyContent="center">
            <Button
              bgColor="teal"
              _hover={{ bgColor: "teal.400" }}
              w="82%"
              onClick={onClickCreateToken}
              isLoading={loading}
              isDisabled={loading}
            >
              <Text color="white" fontSize="20px" fontWeight="bold">
                토큰 생성
              </Text>
            </Button>
          </Flex>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};

export default CreateTokenModal;
