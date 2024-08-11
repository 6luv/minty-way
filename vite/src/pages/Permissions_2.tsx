import React from "react";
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
  useToast,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  IconButton,
  Image,
  Link,
  InputGroup,
  Input,
  InputRightElement,
} from "@chakra-ui/react";
import { FaCopy, FaCaretDown, FaExternalLinkAlt } from "react-icons/fa";
import { SearchIcon } from "@chakra-ui/icons";

const Permissions_2: React.FC = () => {
  const toast = useToast();

  const dummyData = [
    {
      tokenName: "Compound",
      contractAddress: "0xc00e94cb662c3520282e6f5717214004a7f26888",
      permissions: { mint: true, freeze: false, owner: true },
      imageUrl: "./coins/compound.png",
      link: "https://etherscan.io/address/0xc00e94cb662c3520282e6f5717214004a7f26888",
    },
    {
      tokenName: "Curve",
      contractAddress: "0xD533a949740bb3306d119CC777fa900bA034cd52",
      permissions: { mint: false, freeze: false, owner: false },
      imageUrl: "./coins/curve.png",
      link: "https://etherscan.io/address/0xD533a949740bb3306d119CC777fa900bA034cd52",
    },
    {
      tokenName: "LidoFinance",
      contractAddress: "0x5a98fcbea516cf06857215779fd812ca3bef1b32",
      permissions: { mint: false, freeze: true, owner: true },
      imageUrl: "./coins/ldo.png",
      link: "https://etherscan.io/address/0x5a98fcbea516cf06857215779fd812ca3bef1b32",
    },
    {
      tokenName: "Neiro Ethereum",
      contractAddress: "0xee2a03aa6dacf51c18679c516ad5283d8e7c2637",
      permissions: { mint: true, freeze: true, owner: true },
      imageUrl: "./coins/Neiro.png",
      link: "https://etherscan.io/address/0xee2a03aa6dacf51c18679c516ad5283d8e7c2637",
    },
    {
      tokenName: "Compound",
      contractAddress: "0xc00e94cb662c3520282e6f5717214004a7f26888",
      permissions: { mint: true, freeze: false, owner: true },
      imageUrl: "./coins/compound.png",
      link: "https://etherscan.io/address/0xc00e94cb662c3520282e6f5717214004a7f26888",
    },
    {
      tokenName: "Curve",
      contractAddress: "0xD533a949740bb3306d119CC777fa900bA034cd52",
      permissions: { mint: false, freeze: false, owner: false },
      imageUrl: "./coins/curve.png",
      link: "https://etherscan.io/address/0xD533a949740bb3306d119CC777fa900bA034cd52",
    },
    {
      tokenName: "LidoFinance",
      contractAddress: "0x5a98fcbea516cf06857215779fd812ca3bef1b32",
      permissions: { mint: false, freeze: true, owner: true },
      imageUrl: "./coins/ldo.png",
      link: "https://etherscan.io/address/0x5a98fcbea516cf06857215779fd812ca3bef1b32",
    },
    {
      tokenName: "Neiro Ethereum",
      contractAddress: "0xee2a03aa6dacf51c18679c516ad5283d8e7c2637",
      permissions: { mint: true, freeze: true, owner: true },
      imageUrl: "./coins/Neiro.png",
      link: "https://etherscan.io/address/0xee2a03aa6dacf51c18679c516ad5283d8e7c2637",
    },
    {
      tokenName: "Compound",
      contractAddress: "0xc00e94cb662c3520282e6f5717214004a7f26888",
      permissions: { mint: true, freeze: false, owner: true },
      imageUrl: "./coins/compound.png",
      link: "https://etherscan.io/address/0xc00e94cb662c3520282e6f5717214004a7f26888",
    },
    {
      tokenName: "Curve",
      contractAddress: "0xD533a949740bb3306d119CC777fa900bA034cd52",
      permissions: { mint: false, freeze: false, owner: false },
      imageUrl: "./coins/curve.png",
      link: "https://etherscan.io/address/0xD533a949740bb3306d119CC777fa900bA034cd52",
    },
    {
      tokenName: "LidoFinance",
      contractAddress: "0x5a98fcbea516cf06857215779fd812ca3bef1b32",
      permissions: { mint: false, freeze: true, owner: true },
      imageUrl: "./coins/ldo.png",
      link: "https://etherscan.io/address/0x5a98fcbea516cf06857215779fd812ca3bef1b32",
    },
    {
      tokenName: "Neiro Ethereum",
      contractAddress: "0xee2a03aa6dacf51c18679c516ad5283d8e7c2637",
      permissions: { mint: true, freeze: true, owner: true },
      imageUrl: "./coins/Neiro.png",
      link: "https://etherscan.io/address/0xee2a03aa6dacf51c18679c516ad5283d8e7c2637",
    },
  ];

  const handleMintAction = (action: string, tokenName: string) => {
    console.log(`${action} mint for ${tokenName}`);
  };

  const handleFreezeAction = (action: string, tokenName: string) => {
    console.log(`${action} freeze for ${tokenName}`);
  };

  const handleOwnerAction = (action: string, tokenName: string) => {
    console.log(`${action} owner for ${tokenName}`);
  };

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({
      title: "주소 복사됨",
      description: "컨트랙트 주소가 클립보드에 복사되었습니다.",
      status: "success",
      duration: 1000,
      isClosable: true,
      position: "top-right",
    });
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 5)}...${address.slice(-4)}`;
  };

  return (
    <Flex
      w="100%"
      maxHeight="100vh"
      mt="150"
      flexDir="column"
      justifyContent="flex-start"
      alignItems="center"
      bgColor="gray.700"
      color="white"
    >
      <Box w="60%" p={4}>
        <Flex justifyContent="space-between" alignItems="center" mb={4}>
          <Text fontSize="30px" fontWeight="bold" textAlign="left">
            토큰 권한 관리
          </Text>
          <InputGroup w="250px">
            <Input
              placeholder="토큰 검색"
              variant="outline"
              bgColor={"gray.200"}
            />
            <InputRightElement>
              <IconButton
                aria-label="Search"
                icon={<SearchIcon />}
                variant="outline"
                colorScheme="white"
              />
            </InputRightElement>
          </InputGroup>
        </Flex>

        <Box
          maxHeight="650px"
          overflowY="auto"
          sx={{
            scrollbarWidth: "thin", // 스크롤바 얇게
          }}
        >
          <Table variant="simple">
            <Thead>
              <Tr>
                <Th w="25%" fontSize="lg" color="white">
                  토큰 이름
                </Th>
                <Th w="35%" fontSize="lg" color="white">
                  컨트랙트 주소
                </Th>
                <Th w="40%" textAlign="left" fontSize="lg" color="white">
                  권한 변경하기
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {dummyData.map((data, index) => (
                <Tr key={index}>
                  <Td>
                    <Flex alignItems="center">
                      <Image
                        src={data.imageUrl}
                        alt={`${data.tokenName} 이미지`}
                        borderRadius="full"
                        boxSize="30px"
                        mr={2}
                        _hover={{
                          // 테두리에 호버기능 추가
                          transform: "scale(1.1)",
                          border: "2px solid white",
                        }}
                      />
                      <Text fontWeight="extrabold">{data.tokenName}</Text>
                    </Flex>
                  </Td>
                  <Td>
                    <Flex alignItems="center">
                      <Text mr={2} wordBreak="break-all">
                        {truncateAddress(data.contractAddress)}
                      </Text>
                      <IconButton
                        size="sm"
                        colorScheme="brand"
                        variant="outline"
                        aria-label="Copy Address"
                        icon={<FaCopy />}
                        onClick={() => handleCopyAddress(data.contractAddress)}
                        mr={2}
                      />
                      <Link href={data.link} isExternal>
                        <IconButton
                          aria-label="Open Link"
                          icon={<FaExternalLinkAlt />}
                          variant="outline"
                          size="sm"
                          colorScheme="blue"
                        />
                      </Link>
                    </Flex>
                  </Td>
                  <Td textAlign="left">
                    <Menu>
                      <MenuButton
                        as={Button}
                        size="sm"
                        colorScheme={data.permissions.mint ? "brand" : "gray"}
                        variant={data.permissions.mint ? "solid" : "solid"}
                        rightIcon={<FaCaretDown />}
                        mr={2}
                        isDisabled={!data.permissions.mint}
                      >
                        Mint
                      </MenuButton>
                      <MenuList color="black">
                        <MenuItem
                          onClick={() =>
                            handleMintAction("Give", data.tokenName)
                          }
                        >
                          Mint 권한 넘겨주기
                        </MenuItem>
                        <MenuItem
                          onClick={() =>
                            handleMintAction("Revoke", data.tokenName)
                          }
                        >
                          Mint 권한 없애기
                        </MenuItem>
                      </MenuList>
                    </Menu>
                    <Menu>
                      <MenuButton
                        as={Button}
                        size="sm"
                        colorScheme={data.permissions.freeze ? "brand" : "gray"}
                        variant={data.permissions.freeze ? "solid" : "solid"}
                        rightIcon={<FaCaretDown />}
                        mr={2}
                        isDisabled={!data.permissions.freeze}
                      >
                        Freeze
                      </MenuButton>
                      <MenuList color="black">
                        <MenuItem
                          onClick={() =>
                            handleFreezeAction("Give", data.tokenName)
                          }
                        >
                          Freeze 권한 넘겨주기
                        </MenuItem>
                        <MenuItem
                          onClick={() =>
                            handleFreezeAction("Revoke", data.tokenName)
                          }
                        >
                          Freeze 권한 없애기
                        </MenuItem>
                      </MenuList>
                    </Menu>
                    <Menu>
                      <MenuButton
                        as={Button}
                        size="sm"
                        colorScheme={data.permissions.owner ? "brand" : "gray"}
                        variant={data.permissions.owner ? "solid" : "solid"}
                        rightIcon={<FaCaretDown />}
                        isDisabled={!data.permissions.owner}
                      >
                        Owner
                      </MenuButton>
                      <MenuList color="black">
                        <MenuItem
                          onClick={() =>
                            handleOwnerAction("Give", data.tokenName)
                          }
                        >
                          Owner 권한 넘겨주기
                        </MenuItem>
                        <MenuItem
                          onClick={() =>
                            handleOwnerAction("Revoke", data.tokenName)
                          }
                        >
                          Owner 권한 없애기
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
    </Flex>
  );
};

export default Permissions_2;
