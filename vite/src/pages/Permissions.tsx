import React, { useState } from "react";
import {
  Box,
  Flex,
  Text,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Image,
  Divider,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  Input,
  useDisclosure,
} from "@chakra-ui/react";
import { TbCaretDownFilled } from "react-icons/tb";
import Search from "../components/Search";
import { truncateAddress } from "../utils/formatting";
import useToastNotification from "../hooks/useToastNotification";
import dummyData from "../data/dummyData.json";
import { CopyAddressButton, ExternalLinkButton } from "../utils/iconButtons";
import { ethers } from "ethers";
import erc20PermissionsControlData from "../../artifacts/contracts/Permissions/Permissions.sol/ERC20PermissionsControl.json";

const Permissions: React.FC = () => {
  const { showToast } = useToastNotification();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [userAddress, setUserAddress] = useState("");
  const [selectedTokenName, setSelectedTokenName] = useState("");
  async function handleMintAction(action: string, tokenName: string) {
    try {
      // Provider와 Wallet 설정
      const provider = new ethers.JsonRpcProvider(
        "https://arb1.arbitrum.io/rpc"
      );
      const wallet = new ethers.Wallet(
        import.meta.env.VITE_ARBITRUM_PRIVATE_KEY!,
        provider
      );

      // 스마트 계약 인스턴스 생성
      const contractAddress = "0xb84d70Fd8526561126fBA37f623c8Be81FF2d60A"; // 배포된 컨트랙트 주소를 여기에 입력
      const contract = new ethers.Contract(
        contractAddress,
        erc20PermissionsControlData.abi,
        wallet
      );

      let tx;
      if (action === "Give") {
        tx = await contract.addMinter(userAddress);
        await tx.wait(); // 트랜잭션이 완료될 때까지 대기
        console.log(
          `${tokenName} Minter role given to address: ${userAddress}`
        );
        showToast(
          "성공",
          `${tokenName}의 Mint 권한이 ${userAddress}에게 부여되었습니다.`,
          "success"
        );
      } else if (action === "Remove") {
        tx = await contract.removeMinter(userAddress);
        await tx.wait(); // 트랜잭션이 완료될 때까지 대기
        console.log(
          `${tokenName} Minter role removed from address: ${userAddress}`
        );
        showToast(
          "성공",
          `${tokenName}의 Mint 권한이 ${userAddress}으로부터 회수되었습니다.`,
          "success"
        );
      }
    } catch (error) {
      console.error("Error executing contract action:", error);
      const errorMessage =
        action === "Give"
          ? "Mint 권한 부여 중 오류가 발생했습니다."
          : "Mint 권한 회수 중 오류가 발생했습니다.";
      showToast("실패", errorMessage, "error");
    } finally {
      onClose(); // 모달 닫기
    }
  }

  const handleOpenMintModal = (tokenName: string) => {
    setSelectedTokenName(tokenName);
    onOpen(); // 모달 열기
  };

  const handleAddMintRole = () => {
    handleMintAction("Give", selectedTokenName);
  };

  const handleRemoveMintRole = () => {
    handleMintAction("Remove", selectedTokenName);
  };

  const handleFreezeAction = (action: string, tokenName: string) => {
    console.log(`${action} freeze for ${tokenName}`);
  };

  const handleOwnerAction = (action: string, tokenName: string) => {
    console.log(`${action} owner for ${tokenName}`);
  };

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    showToast(
      "주소 복사됨",
      "컨트랙트 주소가 클립보드에 복사되었습니다.",
      "success"
    );
  };

  return (
    <Flex
      w="100%"
      h="85vh"
      p={4}
      my={8}
      mt={12}
      maxH="100vh"
      flexDir="column"
      justifyContent="flex-start"
      alignItems="center"
      bgColor="backgroundColor"
      color="white"
    >
      <Box
        w="80%"
        h="85vh"
        p={6}
        borderRadius="lg"
        bg="boxColor"
        boxShadow="lg"
        border="3px solid"
        borderColor="teal"
      >
        <Flex justifyContent="space-between" alignItems="center" mb={6}>
          <Text fontSize="2xl" fontWeight="bold">
            토큰 권한 관리
          </Text>
          <Search width="300px" placeholder="토큰 검색" />
        </Flex>
        <Divider mb={4} borderColor="gray.600" />
        <Box className="styled-scrollbar">
          <Table variant="simple">
            <Thead>
              <Tr>
                <Th w="25%" fontSize="md" fontWeight="bold" color="gray.400">
                  토큰 이름
                </Th>
                <Th w="35%" fontSize="md" fontWeight="bold" color="gray.400">
                  컨트랙트 주소
                </Th>
                <Th
                  w="40%"
                  textAlign="left"
                  fontSize="md"
                  fontWeight="bold"
                  color="gray.400"
                >
                  권한 변경
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {dummyData.map((data, index) => (
                <Tr key={index} _hover={{ bg: "hoverColor" }}>
                  <Td>
                    <Flex alignItems="center">
                      <Image
                        src={data.imageUrl}
                        alt={`${data.tokenName} 이미지`}
                        borderRadius="full"
                        boxSize="40px"
                        mr={3}
                        _hover={{
                          transform: "scale(1.05)",
                          transition: "transform 0.2s ease-in-out",
                        }}
                      />
                      <Text fontWeight="bold" color="white">
                        {data.tokenName}
                      </Text>
                    </Flex>
                  </Td>
                  <Td>
                    <Flex alignItems="center" gap={1}>
                      <Text
                        mr={2}
                        wordBreak="break-all"
                        color="teal.300"
                        fontWeight="bold"
                      >
                        {truncateAddress(data.contractAddress)}
                      </Text>
                      <CopyAddressButton
                        address={data.contractAddress}
                        size="sm"
                        onCopy={handleCopyAddress}
                      />
                      <ExternalLinkButton href={data.link} size="sm" />
                    </Flex>
                  </Td>
                  <Td textAlign="left">
                    <Menu>
                      <MenuButton
                        as={Button}
                        size="sm"
                        colorScheme="teal"
                        variant="solid"
                        rightIcon={<TbCaretDownFilled />}
                        mr={2}
                        isDisabled={!data.permissions.mint}
                        _hover={{ bg: "teal.600" }}
                      >
                        Mint
                      </MenuButton>
                      <MenuList bgColor={"gray.700"} color="white">
                        <MenuItem
                          bgColor={"gray.700"}
                          _hover={{ bg: "teal.600" }}
                          onClick={() => {
                            setSelectedTokenName(data.tokenName);
                            handleOpenMintModal(data.tokenName);
                          }}
                        >
                          Mint 권한 관리하기
                        </MenuItem>
                        <MenuItem
                          bgColor={"gray.700"}
                          _hover={{ bg: "teal.600" }}
                          onClick={() => {
                            setSelectedTokenName(data.tokenName);
                            handleOpenMintModal(data.tokenName);
                          }}
                        >
                          Mint 권한 관리하기
                        </MenuItem>
                      </MenuList>
                    </Menu>

                    <Menu>
                      <MenuButton
                        as={Button}
                        size="sm"
                        colorScheme="teal"
                        variant="solid"
                        rightIcon={<TbCaretDownFilled />}
                        mr={2}
                        isDisabled={!data.permissions.freeze}
                        _hover={{ bg: "teal.600" }}
                      >
                        Freeze
                      </MenuButton>
                      <MenuList color="black">
                        <MenuItem
                          onClick={() =>
                            handleFreezeAction("Give", data.tokenName)
                          }
                        >
                          Freeze 권한 부여하기
                        </MenuItem>
                        <MenuItem
                          onClick={() =>
                            handleFreezeAction("Revoke", data.tokenName)
                          }
                        >
                          Freeze 권한 회수하기
                        </MenuItem>
                      </MenuList>
                    </Menu>
                    <Menu>
                      <MenuButton
                        as={Button}
                        size="sm"
                        colorScheme="teal"
                        variant="solid"
                        rightIcon={<TbCaretDownFilled />}
                        isDisabled={!data.permissions.owner}
                        _hover={{ bg: "teal.600" }}
                      >
                        Owner
                      </MenuButton>
                      <MenuList color="black">
                        <MenuItem
                          onClick={() =>
                            handleOwnerAction("Give", data.tokenName)
                          }
                        >
                          Owner 권한 부여하기
                        </MenuItem>
                        <MenuItem
                          onClick={() =>
                            handleOwnerAction("Remove", data.tokenName)
                          }
                        >
                          Owner 권한 회수하기
                        </MenuItem>
                      </MenuList>
                    </Menu>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Box>
      </Box>
      {/* Mint 권한 부여하기 모달 */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{selectedTokenName} Mint 권한 관리</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Input
              placeholder="지갑 주소를 입력하세요"
              value={userAddress}
              onChange={(e) => setUserAddress(e.target.value)}
            />
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="blue" mr={3} onClick={handleAddMintRole}>
              권한 부여
            </Button>
            <Button colorScheme="red" mr={3} onClick={handleRemoveMintRole}>
              권한 회수
            </Button>
            <Button variant="ghost" onClick={onClose}>
              취소
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Flex>
  );
};

export default Permissions;
