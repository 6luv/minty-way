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
import PageBox from "../components/PageBox";
import { TbCaretDownFilled } from "react-icons/tb";
import { sendToWorkspace, withQuery } from "../api/client";
import { List, TokenPermissions, TokenSummary } from "../api/types";
import { useApi } from "../hooks/useApi";
import { useWorkspace } from "../hooks/useWorkspace";
import { useWorkspaceAction } from "../hooks/useWorkspaceAction";
import { SAMPLE_WALLET_ADDRESS } from "../lib/wallet";
import SearchInput from "../components/SearchInput";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";
import { truncateAddress } from "../utils/formatting";
import useToastNotification from "../hooks/useToastNotification";
import useDemoNotice from "../hooks/useDemoNotice";
import { CopyAddressButton, ExternalLinkButton } from "../utils/iconButtons";

const Permissions: React.FC = () => {
  const { showToast } = useToastNotification();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const showDemoNotice = useDemoNotice();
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
  const [revokeTarget, setRevokeTarget] = useState({
    tokenAddress: "",
    permission: "",
  });
  const { isSample } = useWorkspace();
  const { run, isPending } = useWorkspaceAction();

  const [userAddressManager, setUserAddressMananger] = useState("");
  const [fromAddress, setFromAddress] = useState(""); // 상태 변수 추가
  const [toAddress, setToAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedTokenNameManager, setSelectedTokenNameManager] = useState("");
  const [selectedActionType, setSelectedActionType] = useState("");
  const [query, setQuery] = useState<string>("");
  const { data, error, retry } = useApi<List<TokenSummary>>(
    withQuery("/tokens", query)
  );
  const tokenList = data?.items ?? [];

  const permissionTypeMap: Record<keyof TokenPermissions, string> = {
    mintable: "발행권한",
    burnable: "소각권한",
    freezable: "동결권한",
    blacklistable: "블랙리스트권한",
    recoverable: "복구권한",
    ownerChangeable: "소유권변경",
  };

  const permissionTypes = Object.keys(
    permissionTypeMap
  ) as (keyof TokenPermissions)[];

  const handleRoleAction = () => {
    onClose();
    showDemoNotice();
  };

  const handleRevokeRole = async () => {
    const { tokenAddress, permission } = revokeTarget;
    await run(() =>
      sendToWorkspace(
        "DELETE",
        `/tokens/${tokenAddress}/permissions/${permission}`
      )
    );
    onRevokeModalClose();
  };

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

  const handleExecuteAction = () => {
    onCloseTokenManager();
    showDemoNotice();
  };

  return (
    <>
      <Tabs position="relative" variant="unstyled">
        <PageBox>
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={4}
            mb={6}
          >
            <TabList>
              <Tab>
                <Text fontSize={{ base: "lg", lg: "2xl" }} fontWeight="bold">
                  토큰 관리
                </Text>
              </Tab>
              <Tab>
                <Text fontSize={{ base: "lg", lg: "2xl" }} fontWeight="bold">
                  권한 관리
                </Text>
              </Tab>
            </TabList>

            <SearchInput
              onSearch={setQuery}
              width={{ base: "full", md: "300px" }}
              placeholder="토큰 검색"
            />
          </Flex>
          <TabIndicator mt="-1.5px" height="4px" bg="teal" borderRadius="1px" />
          <Divider mb={4} borderColor="gray.600" />

          <Box overflowX={{ base: "auto", lg: "visible" }}>
            <TabPanels>
              <TabPanel px={{ base: 0, xl: 4 }}>
                <Table
                  variant="simple"
                  minW={{ base: "720px", lg: 0 }}
                  sx={{ "th, td": { px: { base: 2, xl: 6 } } }}
                >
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
                    {tokenList.map((data) => (
                      <Tr key={data.address} _hover={{ bg: "hoverColor" }}>
                        <Td>
                          <Flex alignItems="center" minW="150px">
                            <TokenImage
                              src={data.imageUrl}
                              alt={`${data.name} 이미지`}
                              borderRadius="full"
                              boxSize="40px"
                              mr={3}
                              _hover={{
                                transform: "scale(1.05)",
                                transition: "transform 0.2s ease-in-out",
                              }}
                            />
                            <Text
                              fontWeight="bold"
                              color="white"
                              wordBreak="break-word"
                            >
                              {data.name}
                            </Text>
                          </Flex>
                        </Td>
                        <Td>
                          <Flex alignItems="center" gap={1}>
                            <Text
                              mr={2}
                              whiteSpace="nowrap"
                              color="teal.300"
                              fontWeight="bold"
                            >
                              {truncateAddress(data.address)}
                            </Text>
                            <CopyAddressButton
                              address={data.address}
                              size="sm"
                              onCopy={handleCopyAddress}
                            />
                            <ExternalLinkButton size="sm" />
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
                              my={1}
                              _hover={{ bg: "teal.600" }}
                              isDisabled={data.kind === "meme"}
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
                                  if (data.kind === "basic") {
                                    return groupIndex === 0;
                                  } else if (data.kind === "pro") {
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
                                            data.name,
                                            actionType
                                          );
                                        }}
                                      >
                                        <Text fontWeight="bold">
                                          {actionType}
                                        </Text>
                                        {/* 실행 */}
                                      </MenuItem>
                                    ))}
                                    {data.kind === "pro" &&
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
                              my={1}
                              _hover={{ bg: "teal.600" }}
                              isDisabled={data.kind !== "pro"}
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
                                          data.name,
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

              <TabPanel px={{ base: 0, xl: 4 }}>
                <Table
                  variant="simple"
                  minW={{ base: "720px", lg: 0 }}
                  sx={{ "th, td": { px: { base: 2, xl: 6 } } }}
                >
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
                    {tokenList.map((data) => (
                      <Tr key={data.address} _hover={{ bg: "hoverColor" }}>
                        <Td>
                          <Flex alignItems="center" minW="150px">
                            <TokenImage
                              src={data.imageUrl}
                              alt={`${data.name} 이미지`}
                              borderRadius="full"
                              boxSize="40px"
                              mr={3}
                              _hover={{
                                transform: "scale(1.05)",
                                transition: "transform 0.2s ease-in-out",
                              }}
                            />
                            <Text
                              fontWeight="bold"
                              color="white"
                              wordBreak="break-word"
                            >
                              {data.name}
                            </Text>
                          </Flex>
                        </Td>
                        <Td>
                          <Flex alignItems="center" gap={1}>
                            <Text
                              mr={2}
                              whiteSpace="nowrap"
                              color="teal.300"
                              fontWeight="bold"
                            >
                              {truncateAddress(data.address)}
                            </Text>
                            <CopyAddressButton
                              address={data.address}
                              size="sm"
                              onCopy={handleCopyAddress}
                            />
                            <ExternalLinkButton size="sm" />
                          </Flex>
                        </Td>
                        <Td textAlign="left">
                          {permissionTypes.map((roleType) => (
                            <Menu key={roleType}>
                              <MenuButton
                                as={Button}
                                size="sm"
                                colorScheme="teal"
                                variant="solid"
                                rightIcon={<TbCaretDownFilled />}
                                mr={2}
                                my={1}
                                isDisabled={!data.permissions[roleType]}
                                _hover={{ bg: "teal.600" }}
                              >
                                {permissionTypeMap[roleType]}
                              </MenuButton>
                              <MenuList bgColor={"gray.700"} color="white">
                                <MenuItem
                                  bgColor={"gray.700"}
                                  _hover={{ bg: "teal.600" }}
                                  onClick={() => {
                                    setSelectedTokenName(data.name);
                                    setSelectedRoleType(
                                      permissionTypeMap[roleType]
                                    );
                                    onOpen();
                                  }}
                                >
                                  {permissionTypeMap[roleType]} 관리하기
                                </MenuItem>
                                <MenuItem
                                  bgColor={"gray.700"}
                                  _hover={{ bg: "teal.600" }}
                                  isDisabled={
                                    isSample &&
                                    data.ownerAddress !==
                                      SAMPLE_WALLET_ADDRESS
                                  }
                                  onClick={() => {
                                    setRevokeTarget({
                                      tokenAddress: data.address,
                                      permission: roleType,
                                    });
                                    setSelectedRoleType(
                                      permissionTypeMap[roleType]
                                    );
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
                    ))}
                  </Tbody>
                </Table>
              </TabPanel>
            </TabPanels>
            {tokenList.length === 0 && (
              <StatusMessage
                error={error}
                onRetry={retry}
                emptyText={data && "검색 결과가 없습니다."}
              />
            )}
          </Box>
        </PageBox>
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
            <Button colorScheme="blue" mr={3} onClick={handleRoleAction}>
              <Text fontWeight="bold">권한 부여</Text>
            </Button>
            <Button
              colorScheme="red"
              mr={3}
              onClick={handleRoleAction}
              isDisabled={selectedRoleType === "소유권변경"}
            >
              <Text fontWeight="bold">권한 회수</Text>
            </Button>
            <Button
              variant="ghost"
              onClick={onClose}
              bgColor="white"
              _hover={{ bgColor: "gray.300" }}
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
              isLoading={isPending}
              onClick={handleRevokeRole}
            >
              권한 없애기
            </Button>
            <Button
              variant="ghost"
              onClick={onRevokeModalClose}
              bgColor="white"
              _hover={{ bgColor: "gray.300" }}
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
            <Button colorScheme="blue" mr={3} onClick={handleExecuteAction}>
              <Text fontWeight="bold">실행</Text>
            </Button>
            <Button
              variant="ghost"
              onClick={onCloseTokenManager}
              bgColor="white"
              _hover={{ bgColor: "gray.400" }}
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
