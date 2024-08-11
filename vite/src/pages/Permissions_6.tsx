import React, { useState } from "react";
import {
  Box,
  Flex,
  Text,
  Button,
  useToast,
  Image,
  Link,
  SimpleGrid,
  VStack,
  HStack,
  IconButton,
  Badge,
} from "@chakra-ui/react";
import { FaCopy, FaExternalLinkAlt, FaShieldAlt, FaLock } from "react-icons/fa";

const Permissions_6: React.FC = () => {
  const toast = useToast();
  const tokensPerPage = 6; // 페이지당 표시할 토큰 수
  const [visibleTokens, setVisibleTokens] = useState(tokensPerPage);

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

  const handleCardClick = (tokenName: string) => {
    toast({
      // 카드 클릭하면 임시로 메세지 나타나도록 했음. 다른 페이지로 넘어갈 용도라서 수정해야 함.
      title: `${tokenName} 카드 클릭됨`,
      description: "카드가 클릭되었습니따.",
      status: "info",
      duration: 1000,
      isClosable: true,
      position: "top-right",
    });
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
      justifyContent="center"
      alignItems="center"
      bgColor="gray.100"
      color="gray.800"
      p={6}
    >
      <Box w="90%" p={6} bg="white" borderRadius="lg" shadow="lg">
        <Text fontSize="3xl" fontWeight="bold" mb={4} textAlign="center">
          토큰 권한 관리하기
        </Text>

        <SimpleGrid columns={[1, null, 3]} spacing={8}>
          {dummyData.slice(0, visibleTokens).map((data, index) => (
            <Box
              key={index}
              p={4}
              borderWidth="1px"
              borderRadius="lg"
              bg="gray.50"
              shadow="md"
              _hover={{ bg: "brand.50" }}
              cursor="pointer"
              onClick={() => handleCardClick(data.tokenName)}
            >
              <VStack align="center">
                <Image
                  src={data.imageUrl}
                  alt={`${data.tokenName} 이미지`}
                  borderRadius="full"
                  boxSize="60px"
                />
                <Text fontWeight="bold" fontSize="lg" mt={3}>
                  {data.tokenName}
                </Text>
                <Text
                  fontSize="sm"
                  color="brand.600"
                  wordBreak="break-all"
                  onClick={(e) => {
                    e.stopPropagation(); // 부모 onClick 방지
                    handleCopyAddress(data.contractAddress);
                  }}
                  cursor="pointer"
                >
                  {data.contractAddress}
                </Text>
                <HStack mt={3}>
                  <IconButton
                    aria-label="Copy Address"
                    icon={<FaCopy />}
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation(); // 부모 onClick 방지
                      handleCopyAddress(data.contractAddress);
                    }}
                  />
                  <Link href={data.link} isExternal>
                    <IconButton
                      aria-label="Open Link"
                      icon={<FaExternalLinkAlt />}
                      size="sm"
                      variant="outline"
                      onClick={(e) => e.stopPropagation()} // 부모 onClick 방지
                    />
                  </Link>
                </HStack>
                <HStack spacing={4} mt={4}>
                  <Badge
                    colorScheme={data.permissions.mint ? "green" : "red"}
                    fontSize="0.8em"
                    px={2}
                    py={1}
                    borderRadius="md"
                    display="flex"
                    alignItems="center"
                  >
                    <FaShieldAlt style={{ marginRight: "5px" }} />
                    추가발행
                  </Badge>
                  <Badge
                    colorScheme={data.permissions.freeze ? "green" : "red"}
                    fontSize="0.8em"
                    px={2}
                    py={1}
                    borderRadius="md"
                    display="flex"
                    alignItems="center"
                  >
                    <FaLock style={{ marginRight: "5px" }} />
                    동결권한
                  </Badge>
                  <Badge
                    colorScheme={data.permissions.owner ? "green" : "red"}
                    fontSize="0.8em"
                    px={2}
                    py={1}
                    borderRadius="md"
                    display="flex"
                    alignItems="center"
                  >
                    <FaShieldAlt style={{ marginRight: "5px" }} />
                    Owner
                  </Badge>
                </HStack>
              </VStack>
            </Box>
          ))}
        </SimpleGrid>

        {visibleTokens < dummyData.length && (
          <Flex justifyContent="center" mt={8}>
            <Button onClick={showMoreTokens} colorScheme="brand">
              더 보기
            </Button>
          </Flex>
        )}
      </Box>
    </Flex>
  );
};

export default Permissions_6;
