import React, { useEffect, useState } from "react";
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
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  TabIndicator,
} from "@chakra-ui/react";
import { TbCaretDownFilled } from "react-icons/tb";
import Search from "../components/Search";
import { truncateAddress } from "../utils/formatting";
import useToastNotification from "../hooks/useToastNotification";
import { CopyAddressButton, ExternalLinkButton } from "../utils/iconButtons";
import { ethers } from "ethers";
import erc20PermissionsControlData from "../../artifacts/contracts/permissions/proPlan.sol/MintyWay_MintPro.json";
import { useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";

//  Permissions 타입 정의
type Permissions = {
  발행권한?: boolean;
  소각권한?: boolean;
  동결권한?: boolean;
  블랙리스트권한?: boolean;
  복구권한?: boolean;
  소유권변경?: boolean;
};

const Permissions: React.FC = () => {
  const { showToast } = useToastNotification();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const { signer } = useOutletContext<OutletContext>();
  const {
    isOpen: isRevokeModalOpen,
    onOpen: onRevokeModalOpen,
    onClose: onRevokeModalClose,
  } = useDisclosure();
  const {
    isOpen: isOpenTokenManager,
    onOpen: onOpenTokenManager,
    onClose: onCloseTokenManager,
  } = useDisclosure();
  const [userAddress, setUserAddress] = useState("");
  const [selectedTokenName, setSelectedTokenName] = useState(""); // 상태 초기화
  const [selectedRoleType, setSelectedRoleType] = useState("");

  const [userAddressManager, setUserAddressMananger] = useState("");
  const [fromAddress, setFromAddress] = useState(""); // 상태 변수 추가
  const [toAddress, setToAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedTokenNameManager, setSelectedTokenNameManager] = useState("");
  const [selectedActionType, setSelectedActionType] = useState("");
  const [filteredData, setFilteredData] = useState<TokenData[]>([]);

  const [tokenList, setTokenList] = useState<IToken[]>([]);
  const [selectedTokenAddress, setSelectedTokenAddress] = useState<string>("");

  const [permissionLoading, setPermissionLoading] = useState<boolean>(false);
  const [revokeLoading, setRevokeLoading] = useState<boolean>(false);
  const [tokenActionLoading, setTokenActionLoading] = useState<boolean>(false);

  const permissionTypeMap: { [key: string]: string } = {
    isMintable: "발행권한",
    isBurnable: "소각권한",
    isFreezable: "동결권한",
    isBlacklistable: "블랙리스트권한",
    isRecoverable: "복구권한",
    isOwnerChangeable: "소유권변경",
  };

  useEffect(() => {
    const storedNewTokenList = JSON.parse(
      localStorage.getItem("newTokens") || "[]"
    );
    setTokenList(storedNewTokenList);
  }, []);

  useEffect(() => console.log(selectedTokenAddress), [selectedTokenAddress]);

  async function handleRoleAction(
    action: string,
    roleType: string,
    tokenName: string,
    userAddress: string
  ) {
    if (!tokenName || !roleType) {
      console.error("Token name or role type is missing");
      return;
    }

    try {
      setPermissionLoading(true);
      const contractAddress = selectedTokenAddress;
      const contract = new ethers.Contract(
        contractAddress,
        erc20PermissionsControlData.abi,
        signer
      );

      let tx;
      if (action === "Give") {
        switch (roleType) {
          case "발행권한":
            tx = await contract.addMinter(userAddress, { gasLimit: 55000 });
            break;
          case "소각권한":
            tx = await contract.addBurner(userAddress, { gasLimit: 55000 });
            break;
          case "동결권한":
            tx = await contract.addFreezer(userAddress, { gasLimit: 55000 });
            break;
          case "블랙리스트권한":
            tx = await contract.addBlacklistManager(userAddress, {
              gasLimit: 55000,
            });
            break;
          case "복구권한":
            tx = await contract.addRecoverer(userAddress);
            break;
          case "소유권변경":
            tx = await contract.transferOwnership(userAddress, {
              gasLimit: 55000,
            });
            break;
          default:
            throw new Error("Unknown role type");
        }
        await tx.wait();
        console.log(
          `${tokenName} ${roleType} role given to address: ${userAddress}`
        );
        showToast(
          "성공",
          `${tokenName}의 ${roleType} 권한이 ${userAddress}에게 부여되었습니다.`,
          "success"
        );
      } else if (action === "Remove") {
        switch (roleType) {
          case "발행권한":
            tx = await contract.removeMinter(userAddress, { gasLimit: 55000 });
            break;
          case "소각권한":
            tx = await contract.removeBurner(userAddress, { gasLimit: 55000 });
            break;
          case "동결권한":
            tx = await contract.removeFreezer(userAddress, { gasLimit: 55000 });
            break;
          case "블랙리스트권한":
            tx = await contract.removeBlacklistManager(userAddress, {
              gasLimit: 55000,
            });
            break;
          case "복구권한":
            tx = await contract.removeRecoverer(userAddress, {
              gasLimit: 55000,
            });
            break;
          default:
            throw new Error("Unknown role type");
        }
        await tx.wait();
        console.log(
          `${tokenName} ${roleType} role removed from address: ${userAddress}`
        );
        showToast(
          "성공",
          `${tokenName}의 ${roleType} 권한이 ${userAddress}으로부터 회수되었습니다.`,
          "success"
        );
      }
    } catch (error) {
      console.error("Error executing contract action:", error);
      const errorMessage =
        action === "Give"
          ? `${roleType} 권한 부여 중 오류가 발생했습니다.`
          : `${roleType} 권한 회수 중 오류가 발생했습니다.`;
      showToast("실패", errorMessage, "error");
    } finally {
      onClose();
      setPermissionLoading(false);
    }
  }

  // const handleOpenRoleModal = (tokenName: string, roleType: string) => {
  //   setSelectedTokenName(tokenName);
  //   setSelectedRoleType(roleType);
  //   onOpen();
  // };

  const handleAddRole = () => {
    handleRoleAction("Give", selectedRoleType, selectedTokenName, userAddress);
  };

  const handleRemoveRole = () => {
    handleRoleAction(
      "Remove",
      selectedRoleType,
      selectedTokenName,
      userAddress
    );
  };

  const handleRevokeRole = async (roleType: string) => {
    try {
      setRevokeLoading(true);
      const contractAddress = selectedTokenAddress;
      const contract = new ethers.Contract(
        contractAddress,
        erc20PermissionsControlData.abi,
        signer
      );

      const storedNewTokenList = JSON.parse(
        localStorage.getItem("newTokens") || "[]"
      );

      const foundToken = storedNewTokenList.find(
        (token: IToken) => token.tokenInfo.token_address === contractAddress
      );
      console.log("foundToken : ", foundToken);

      let tx;
      switch (roleType) {
        case "발행권한":
          tx = await contract.revokeMinter({ gasLimit: 50000 });
          foundToken.permissions.isMintable = false;
          break;
        case "소각권한":
          tx = await contract.revokeBurner({ gasLimit: 50000 });
          foundToken.permissions.isBurnable = false;
          break;
        case "동결권한":
          tx = await contract.revokeFreezer({ gasLimit: 50000 });
          foundToken.permissions.isFreezable = false;
          break;
        case "블랙리스트권한":
          tx = await contract.revokeBlacklistManager({ gasLimit: 50000 });
          foundToken.permissions.isBlacklistable = false;
          break;
        case "복구권한":
          tx = await contract.revokeRecoverer({ gasLimit: 50000 });
          foundToken.permissions.isRecoverable = false;
          break;
        case "소유권변경":
          tx = await contract.revokeOwnership({ gasLimit: 55000 });
          foundToken.permissions.isOwnerChangeable = false;
          break;
        default:
          throw new Error("Unknown role type");
      }

      await tx.wait();
      console.log(`${roleType} role revoked.`);
      showToast("성공", `${roleType} 권한이 제거되었습니다.`, "success");
      localStorage.setItem("newTokens", JSON.stringify(storedNewTokenList));
    } catch (error) {
      console.error(`Error revoking ${roleType} role:`, error);
      showToast(
        "실패",
        `${roleType} 권한 제거 중 오류가 발생했습니다.`,
        "error"
      );
    } finally {
      onRevokeModalClose();
      setRevokeLoading(false);
    }
  };

  // const handleFreezeAction = (action: string, tokenName: string) => {
  //   console.log(`${action} freeze for ${tokenName}`);
  // };

  // const handleOwnerAction = (action: string, tokenName: string) => {
  //   console.log(`${action} owner for ${tokenName}`);
  // };

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    showToast(
      "주소 복사됨",
      "컨트랙트 주소가 클립보드에 복사되었습니다.",
      "success"
    );
  };

  const handleOpenActionModal = (tokenName: string, actionType: string) => {
    setSelectedTokenNameManager(tokenName);
    setSelectedActionType(actionType);
    onOpenTokenManager();
  };

  async function handleTokenAction(
    action: string,
    userAddressManager: string,
    fromAddress: string = "",
    toAddress: string = "",
    amount: string
  ) {
    try {
      setTokenActionLoading(true);
      const contractAddress = selectedTokenAddress;
      const contract = new ethers.Contract(
        contractAddress,
        erc20PermissionsControlData.abi,
        signer
      );

      let tx;
      switch (action) {
        case "추가발행":
          tx = await contract.mint(
            userAddressManager,
            ethers.parseUnits(amount, "ether"),
            { gasLimit: 80000 }
          );
          break;
        case "소각":
          tx = await contract.burn(
            userAddressManager,
            ethers.parseUnits(amount, "ether"),
            { gasLimit: 80000 }
          );
          break;
        case "주소 동결":
          tx = await contract.freezeAccount(userAddressManager, {
            gasLimit: 500000,
          });
          break;
        case "주소 동결 해제":
          tx = await contract.unfreezeAccount(userAddressManager, {
            gasLimit: 80000,
          });
          break;
        case "블랙리스트 등록":
          tx = await contract.addToBlacklist(userAddressManager, {
            gasLimit: 550000,
          });
          break;
        case "블랙리스트 해제":
          tx = await contract.removeFromBlacklist(userAddressManager, {
            gasLimit: 80000,
          });
          break;
        case "복구":
          tx = await contract.recover(
            fromAddress,
            toAddress,
            ethers.parseUnits(amount, "ether"),
            { gasLimit: 80000 }
          );
          break;
        default:
          throw new Error("Unknown action type");
      }

      await tx.wait();
      showToast(
        "성공",
        `${action} 작업이 성공적으로 수행되었습니다.`,
        "success"
      );
    } catch (error) {
      console.error(`Error executing ${action}:`, error);
      showToast("실패", `${action} 작업 중 오류가 발생했습니다.`, "error");
    } finally {
      onCloseTokenManager();
      setTokenActionLoading(false);
    }
  }

  const handleExecuteAction = () => {
    const fromAddr = selectedActionType === "복구" ? fromAddress : "";
    const toAddr = selectedActionType === "복구" ? toAddress : "";
    handleTokenAction(
      selectedActionType,
      userAddressManager,
      fromAddr,
      toAddr,
      amount
    );
  };

  return (
    <>
      <Tabs position="relative" variant="unstyled">
        <Flex
          w="100%"
          h="85vh"
          p={4}
          my={8}
          mt={12}
          maxH="85vh"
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
              <TabList>
                <Tab>
                  <Text fontSize="2xl" fontWeight="bold">
                    토큰 관리
                  </Text>
                </Tab>
                <Tab>
                  <Text fontSize="2xl" fontWeight="bold">
                    권한 관리
                  </Text>
                </Tab>
              </TabList>

              <Search
                filteredData={filteredData}
                setFilteredData={setFilteredData}
                width="300px"
                placeholder="토큰 검색"
              />
            </Flex>
            <TabIndicator
              mt="-1.5px"
              height="4px"
              bg="teal"
              borderRadius="1px"
            />
            <Divider mb={4} borderColor="gray.600" />

            <Box className="styled-scrollbar">
              <TabPanels>
                <TabPanel>
                  <Table variant="simple">
                    <Thead>
                      <Tr>
                        <Th
                          w="13%"
                          fontSize="md"
                          fontWeight="bold"
                          color="gray.400"
                        >
                          토큰 이름
                        </Th>
                        <Th
                          w="20%"
                          fontSize="md"
                          fontWeight="bold"
                          color="gray.400"
                        >
                          컨트랙트 주소
                        </Th>
                        <Th
                          w="45%"
                          textAlign="left"
                          fontSize="md"
                          fontWeight="bold"
                          color="gray.400"
                        >
                          토큰 및 사용자 관리
                        </Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {tokenList.map((data, index) => (
                        <Tr key={index} _hover={{ bg: "hoverColor" }}>
                          <Td>
                            <Flex alignItems="center">
                              <Image
                                src={data.tokenInfo.logo}
                                alt={`${data.tokenInfo.name} 이미지`}
                                borderRadius="full"
                                boxSize="40px"
                                mr={3}
                                _hover={{
                                  transform: "scale(1.05)",
                                  transition: "transform 0.2s ease-in-out",
                                }}
                              />
                              <Text fontWeight="bold" color="white">
                                {data.tokenInfo.name}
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
                                w="40%"
                              >
                                {truncateAddress(data.tokenInfo.token_address)}
                              </Text>
                              <CopyAddressButton
                                address={data.tokenInfo.token_address}
                                size="sm"
                                onCopy={handleCopyAddress}
                              />
                              <ExternalLinkButton
                                href={data.tokenInfo.token_address}
                                size="sm"
                              />
                            </Flex>
                          </Td>
                          <Td textAlign="left">
                            {/* 토큰 관리 그룹 */}
                            <Menu>
                              <MenuButton
                                as={Button}
                                size="sm"
                                colorScheme="teal"
                                variant="solid"
                                rightIcon={<TbCaretDownFilled />}
                                mr={2}
                                _hover={{ bg: "teal.600" }}
                                isDisabled={
                                  data.templateIndex == 0 ? true : false
                                }
                              >
                                토큰 관리
                              </MenuButton>
                              <MenuList bgColor={"gray.700"} color="white">
                                {/* 토큰 관리 메뉴 */}
                                {[
                                  ["추가발행", "소각"], // 첫 번째 그룹: Mint와 Burn
                                  ["복구"], // 두 번째 그룹: Recover
                                ]
                                  .filter((_, groupIndex) => {
                                    if (data.templateIndex === 1) {
                                      return groupIndex === 0;
                                    } else if (data.templateIndex === 2) {
                                      return true;
                                    }
                                    return false;
                                  })
                                  .map((group, groupIndex) => (
                                    <React.Fragment key={groupIndex}>
                                      {group.map((actionType) => (
                                        <MenuItem
                                          key={actionType}
                                          bgColor={"gray.700"}
                                          _hover={{ bg: "teal.600" }}
                                          onClick={() => {
                                            handleOpenActionModal(
                                              data.tokenInfo.name,
                                              actionType
                                            );
                                            setSelectedTokenAddress(
                                              data.tokenInfo.token_address
                                            );
                                          }}
                                        >
                                          <Text fontWeight="bold">
                                            {actionType}
                                          </Text>
                                          {/* 실행 */}
                                        </MenuItem>
                                      ))}
                                      {data.templateIndex === 2 &&
                                        groupIndex === 0 && <Divider my={1} />}
                                      {/* 첫 번째 그룹 뒤에 구분선 추가 */}
                                    </React.Fragment>
                                  ))}
                              </MenuList>
                            </Menu>

                            {/* 사용자 관리 그룹 */}
                            <Menu>
                              <MenuButton
                                as={Button}
                                size="sm"
                                colorScheme="teal"
                                variant="solid"
                                rightIcon={<TbCaretDownFilled />}
                                mr={2}
                                _hover={{ bg: "teal.600" }}
                                isDisabled={
                                  data.templateIndex == 2 ? false : true
                                }
                              >
                                사용자 관리
                              </MenuButton>
                              <MenuList bgColor={"gray.700"} color="white">
                                {[
                                  ["주소 동결", "주소 동결 해제"],
                                  ["블랙리스트 등록", "블랙리스트 해제"],
                                ].map((group, groupIndex) => (
                                  <React.Fragment key={groupIndex}>
                                    {group.map((actionType) => (
                                      <MenuItem
                                        key={actionType}
                                        bgColor={"gray.700"}
                                        _hover={{ bg: "teal.600" }}
                                        onClick={() =>
                                          handleOpenActionModal(
                                            data.tokenInfo.name,
                                            actionType
                                          )
                                        }
                                      >
                                        {actionType}
                                        {/* 실행 */}
                                      </MenuItem>
                                    ))}
                                    {groupIndex < 1 && <Divider my={1} />}
                                  </React.Fragment>
                                ))}
                              </MenuList>
                            </Menu>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TabPanel>

                <TabPanel>
                  <Table variant="simple">
                    <Thead>
                      <Tr>
                        <Th
                          w="13%"
                          fontSize="md"
                          fontWeight="bold"
                          color="gray.400"
                        >
                          토큰 이름
                        </Th>
                        <Th
                          w="20%"
                          fontSize="md"
                          fontWeight="bold"
                          color="gray.400"
                        >
                          컨트랙트 주소
                        </Th>
                        <Th
                          w="45%"
                          textAlign="left"
                          fontSize="md"
                          fontWeight="bold"
                          color="gray.400"
                        >
                          권한 및 기능 관리
                        </Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {tokenList.map((data, index) => (
                        <Tr key={index} _hover={{ bg: "hoverColor" }}>
                          <Td>
                            <Flex alignItems="center">
                              <Image
                                src={data.tokenInfo.logo}
                                alt={`${data.tokenInfo.name} 이미지`}
                                borderRadius="full"
                                boxSize="40px"
                                mr={3}
                                _hover={{
                                  transform: "scale(1.05)",
                                  transition: "transform 0.2s ease-in-out",
                                }}
                              />
                              <Text fontWeight="bold" color="white">
                                {data.tokenInfo.name}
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
                                w="40%"
                              >
                                {truncateAddress(data.tokenInfo.token_address)}
                              </Text>
                              <CopyAddressButton
                                address={data.tokenInfo.token_address}
                                size="sm"
                                onCopy={handleCopyAddress}
                              />
                              <ExternalLinkButton
                                href={data.tokenInfo.token_address}
                                size="sm"
                              />
                            </Flex>
                          </Td>
                          <Td textAlign="left">
                            {Object.entries(data.permissions).map(
                              ([roleType, value]) => (
                                <Menu key={roleType}>
                                  <MenuButton
                                    as={Button}
                                    size="sm"
                                    colorScheme="teal"
                                    variant="solid"
                                    rightIcon={<TbCaretDownFilled />}
                                    mr={2}
                                    isDisabled={value ? false : true}
                                    _hover={{ bg: "teal.600" }}
                                  >
                                    {permissionTypeMap[roleType]}
                                  </MenuButton>
                                  <MenuList bgColor={"gray.700"} color="white">
                                    <MenuItem
                                      bgColor={"gray.700"}
                                      _hover={{ bg: "teal.600" }}
                                      onClick={() => {
                                        setSelectedTokenName(
                                          data.tokenInfo.name
                                        );
                                        setSelectedRoleType(
                                          permissionTypeMap[roleType]
                                        );
                                        setSelectedTokenAddress(
                                          data.tokenInfo.token_address
                                        );
                                        onOpen();
                                      }}
                                    >
                                      {permissionTypeMap[roleType]} 관리하기
                                    </MenuItem>
                                    <MenuItem
                                      bgColor={"gray.700"}
                                      _hover={{ bg: "teal.600" }}
                                      onClick={() => {
                                        setSelectedTokenName(
                                          data.tokenInfo.name
                                        );
                                        setSelectedRoleType(
                                          permissionTypeMap[roleType]
                                        );
                                        setSelectedTokenAddress(
                                          data.tokenInfo.token_address
                                        );
                                        onRevokeModalOpen();
                                      }}
                                    >
                                      권한 및 기능 없애기
                                    </MenuItem>
                                  </MenuList>
                                </Menu>
                              )
                            )}
                          </Td>
                        </Tr>
                      ))}
                      {/* {dummyData.map((data, index) => (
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
                              <ExternalLinkButton
                                href={data.contractAddress}
                                size="sm"
                              />
                            </Flex>
                          </Td>
                          <Td textAlign="left">
                            {[
                              "발행권한",
                              "소각권한",
                              "동결권한",
                              "블랙리스트권한",
                              "복구권한",
                              "소유권변경",
                            ].map((roleType) => (
                              <Menu key={roleType}>
                                <MenuButton
                                  as={Button}
                                  size="sm"
                                  colorScheme="teal"
                                  variant="solid"
                                  rightIcon={<TbCaretDownFilled />}
                                  mr={2}
                                  isDisabled={
                                    !isPermissionGranted(
                                      data.permissions,
                                      roleType
                                    )
                                  }
                                  _hover={{ bg: "teal.600" }}
                                >
                                  {roleType}
                                </MenuButton>
                                <MenuList bgColor={"gray.700"} color="white">
                                  <MenuItem
                                    bgColor={"gray.700"}
                                    _hover={{ bg: "teal.600" }}
                                    onClick={() => {
                                      setSelectedTokenName(data.tokenName);
                                      setSelectedRoleType(roleType);
                                      onOpen();
                                    }}
                                  >
                                    {roleType} 관리하기
                                  </MenuItem>
                                  <MenuItem
                                    bgColor={"gray.700"}
                                    _hover={{ bg: "teal.600" }}
                                    onClick={() => {
                                      setSelectedTokenName(data.tokenName);
                                      setSelectedRoleType(roleType);
                                      onRevokeModalOpen();
                                    }}
                                  >
                                    권한 및 기능 없애기
                                  </MenuItem>
                                </MenuList>
                              </Menu>
                            ))}
                          </Td>
                        </Tr>
                      ))} */}
                    </Tbody>
                  </Table>
                </TabPanel>
              </TabPanels>
            </Box>
          </Box>
        </Flex>
      </Tabs>
      {/* 권한 관리 모달 */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent
          bgColor="backgroundColor"
          border="3px solid"
          borderColor="teal"
        >
          <ModalHeader>
            <Text color="white" fontWeight="bold">
              {selectedTokenName} {selectedRoleType} 관리
            </Text>
          </ModalHeader>
          <ModalCloseButton color="white" />
          <ModalBody>
            <Input
              color="white"
              placeholder="지갑 주소를 입력하세요"
              value={userAddress}
              onChange={(e) => setUserAddress(e.target.value)}
              _focus={{
                outline: "none",
                boxShadow: "none",
                borderColor: "teal",
                color: "white",
              }}
            />
          </ModalBody>
          <ModalFooter>
            <Button
              colorScheme="blue"
              mr={3}
              onClick={handleAddRole}
              isLoading={permissionLoading}
              isDisabled={permissionLoading}
            >
              <Text fontWeight="bold">권한 부여</Text>
            </Button>
            <Button
              colorScheme="red"
              mr={3}
              onClick={handleRemoveRole}
              isLoading={permissionLoading}
              isDisabled={
                selectedRoleType === "소유권변경" || permissionLoading
              }
            >
              <Text fontWeight="bold">권한 회수</Text>
            </Button>
            <Button
              variant="ghost"
              onClick={onClose}
              bgColor="white"
              _hover={{ bgColor: "gray.300" }}
              isLoading={permissionLoading}
              isDisabled={permissionLoading}
            >
              <Text fontWeight="bold">취소</Text>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* 권한 및 기능 없애기 모달 */}
      <Modal isOpen={isRevokeModalOpen} onClose={onRevokeModalClose} size="lg">
        <ModalOverlay />
        <ModalContent
          bgColor="backgroundColor"
          border="3px solid"
          borderColor="teal"
        >
          <ModalHeader>
            <Text color="white" fontWeight="bold" fontSize="18px">
              권한 및 기능 없애기
            </Text>
          </ModalHeader>
          <ModalCloseButton color="white" />
          <ModalBody>
            <Text color="white" fontWeight="bold" fontSize="20px">
              주의! {selectedRoleType}을 없애면 복구할 수 없습니다.
            </Text>
          </ModalBody>
          <ModalFooter>
            <Button
              colorScheme="red"
              mr={3}
              onClick={() => handleRevokeRole(selectedRoleType)}
              isLoading={revokeLoading}
              isDisabled={revokeLoading}
            >
              권한 없애기
            </Button>
            <Button
              variant="ghost"
              onClick={onRevokeModalClose}
              bgColor="white"
              _hover={{ bgColor: "gray.300" }}
              isLoading={revokeLoading}
              isDisabled={revokeLoading}
            >
              취소
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      {/* 액션 모달 */}
      <Modal isOpen={isOpenTokenManager} onClose={onCloseTokenManager}>
        <ModalOverlay />
        <ModalContent
          bgColor="backgroundColor"
          border="3px solid"
          borderColor="teal"
        >
          <ModalHeader>
            <Text color="white" fontWeight="bold">
              {selectedTokenNameManager} {selectedActionType} 실행
            </Text>
          </ModalHeader>
          <ModalCloseButton color="white" />
          <ModalBody>
            {/* Recover가 아닌 경우에만 userAddressManager 필드를 표시 */}
            {selectedActionType !== "복구" && (
              <Input
                placeholder="지갑 주소를 입력하세요"
                value={userAddressManager}
                textColor="white"
                onChange={(e) => setUserAddressMananger(e.target.value)}
                _focus={{
                  outline: "none",
                  boxShadow: "none",
                  borderColor: "teal",
                  textColor: "white",
                }}
              />
            )}
            {(selectedActionType === "추가발행" ||
              selectedActionType === "소각" ||
              selectedActionType === "복구") && (
              <Input
                mt={4}
                placeholder="수량을 입력하세요"
                value={amount}
                textColor="white"
                onChange={(e) => setAmount(e.target.value)}
                _focus={{
                  outline: "none",
                  boxShadow: "none",
                  borderColor: "teal",
                  textColor: "white",
                }}
              />
            )}
            {selectedActionType === "복구" && (
              <>
                <Input
                  mt={4}
                  placeholder="보내는 사람의 주소를 입력하세요"
                  value={fromAddress}
                  textColor="white"
                  onChange={(e) => setFromAddress(e.target.value)}
                  _focus={{
                    outline: "none",
                    boxShadow: "none",
                    borderColor: "teal",
                    textColor: "white",
                  }}
                />
                <Input
                  mt={4}
                  placeholder="받는 사람의 주소를 입력하세요"
                  value={toAddress}
                  textColor="white"
                  onChange={(e) => setToAddress(e.target.value)}
                  _focus={{
                    outline: "none",
                    boxShadow: "none",
                    borderColor: "teal",
                    textColor: "white",
                  }}
                />
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button
              colorScheme="blue"
              mr={3}
              onClick={handleExecuteAction}
              isLoading={tokenActionLoading}
              isDisabled={tokenActionLoading}
            >
              <Text fontWeight="bold">실행</Text>
            </Button>
            <Button
              variant="ghost"
              onClick={onCloseTokenManager}
              bgColor="white"
              _hover={{ bgColor: "gray.400" }}
              isLoading={tokenActionLoading}
              isDisabled={tokenActionLoading}
            >
              <Text fontWeight="bold">취소</Text>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

export default Permissions;
