import React, { useState } from "react";
import {
  Box,
  Flex,
  Text,
  Button,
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
  SimpleGrid,
} from "@chakra-ui/react";
import { FaCopy, FaCaretDown, FaExternalLinkAlt } from "react-icons/fa";
import { SearchIcon } from "@chakra-ui/icons";

const Permissions_5: React.FC = () => {
  const toast = useToast();
  const tokensPerPage = 8; // 페이지당 표시할 토큰 수
  const [visibleTokens, setVisibleTokens] = useState(tokensPerPage); // 초기 표시할 토큰 수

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

  const showMoreTokens = () => {
    setVisibleTokens((prev) => prev + tokensPerPage);
  };

  return (
    <Flex
      w="100%"
      minHeight="100vh"
      mt="50px"
      flexDir="column"
      justifyContent="flex-start"
      alignItems="center"
      bgColor="gray.50"
      color="gray.900"
      p={6}
    >
      <Box w="80%" p={6}>
        <Flex justifyContent="space-between" alignItems="center" mb={6}>
          <Text fontSize="3xl" fontWeight="bold">
            토큰 권한 관리하기
          </Text>
          <InputGroup w="300px">
            <Input
              placeholder="내 토큰 검색"
              variant="outline"
              bgColor="white"
              _placeholder={{ color: "gray.500" }}
              _focus={{ borderColor: "teal.500" }}
              color="gray.900"
            />
            <InputRightElement>
              <IconButton
                aria-label="Search"
                icon={<SearchIcon />}
                variant="outline"
                colorScheme="teal"
              />
            </InputRightElement>
          </InputGroup>
        </Flex>

        <SimpleGrid columns={[1, null, 2]} spacing={6}>
          {dummyData.slice(0, visibleTokens).map((data, index) => (
            <Box
              key={index}
              p={5}
              shadow="md"
              borderWidth="1px"
              borderRadius="lg"
              bg="white"
            >
              <Flex alignItems="center" mb={4}>
                <Image
                  src={data.imageUrl}
                  alt={`${data.tokenName} 이미지`}
                  borderRadius="full"
                  boxSize="50px"
                  mr={4}
                />
                <Box>
                  <Text fontWeight="bold" fontSize="xl">
                    {data.tokenName}
                  </Text>
                  <Flex alignItems="center">
                    <Text
                      color="teal.500"
                      fontSize="sm"
                      wordBreak="break-all"
                      mr={2}
                    >
                      {truncateAddress(data.contractAddress)}
                    </Text>
                    <IconButton
                      size="sm"
                      colorScheme="teal"
                      variant="ghost"
                      aria-label="Copy Address"
                      icon={<FaCopy />}
                      onClick={() => handleCopyAddress(data.contractAddress)}
                      mr={2}
                    />
                    <Link href={data.link} isExternal>
                      <IconButton
                        aria-label="Open Link"
                        icon={<FaExternalLinkAlt />}
                        variant="ghost"
                        size="sm"
                        colorScheme="teal"
                      />
                    </Link>
                  </Flex>
                </Box>
              </Flex>
              <Flex justifyContent="space-between">
                <Menu>
                  <MenuButton
                    as={Button}
                    size="sm"
                    colorScheme="teal"
                    variant="solid"
                    rightIcon={<FaCaretDown />}
                    isDisabled={!data.permissions.mint}
                  >
                    Mint
                  </MenuButton>
                  <MenuList>
                    <MenuItem
                      onClick={() => handleMintAction("Give", data.tokenName)}
                    >
                      Transfer Mint Permission
                    </MenuItem>
                    <MenuItem
                      onClick={() => handleMintAction("Revoke", data.tokenName)}
                    >
                      Revoke Mint Permission
                    </MenuItem>
                  </MenuList>
                </Menu>
                <Menu>
                  <MenuButton
                    as={Button}
                    size="sm"
                    colorScheme="teal"
                    variant="solid"
                    rightIcon={<FaCaretDown />}
                    isDisabled={!data.permissions.freeze}
                  >
                    Freeze
                  </MenuButton>
                  <MenuList>
                    <MenuItem
                      onClick={() => handleFreezeAction("Give", data.tokenName)}
                    >
                      Transfer Freeze Permission
                    </MenuItem>
                    <MenuItem
                      onClick={() =>
                        handleFreezeAction("Revoke", data.tokenName)
                      }
                    >
                      Revoke Freeze Permission
                    </MenuItem>
                  </MenuList>
                </Menu>
                <Menu>
                  <MenuButton
                    as={Button}
                    size="sm"
                    colorScheme="teal"
                    variant="solid"
                    rightIcon={<FaCaretDown />}
                    isDisabled={!data.permissions.owner}
                  >
                    Owner
                  </MenuButton>
                  <MenuList>
                    <MenuItem
                      onClick={() => handleOwnerAction("Give", data.tokenName)}
                    >
                      Transfer Owner Permission
                    </MenuItem>
                    <MenuItem
                      onClick={() =>
                        handleOwnerAction("Revoke", data.tokenName)
                      }
                    >
                      Revoke Owner Permission
                    </MenuItem>
                  </MenuList>
                </Menu>
              </Flex>
            </Box>
          ))}
        </SimpleGrid>

        {visibleTokens < dummyData.length && (
          <Flex justifyContent="center" mt={6}>
            <Button onClick={showMoreTokens} colorScheme="teal" variant="solid">
              더보기
            </Button>
          </Flex>
        )}
      </Box>
    </Flex>
  );
};

export default Permissions_5;
