import {
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  IconButton,
  Image,
  Text,
  useToast,
  Link,
  Box,
} from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import { TbCopy, TbExternalLink } from "react-icons/tb";
import Search from "../components/Search";

const MyPage: FC = () => {
  const [myToken, setMyToken] = useState<IMyToken[]>([]);

  const tempMyToken = () => {
    setMyToken([
      ...myToken,
      {
        image: "../public/coin.png",
        name: "Name1",
        symbol: "Symbol1",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name2",
        symbol: "Symbol2",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name3",
        symbol: "Symbol3",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name4",
        symbol: "Symbol4",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name5",
        symbol: "Symbol5",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name6",
        symbol: "Symbol6",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name7",
        symbol: "Symbol7",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name8",
        symbol: "Symbol8",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name9",
        symbol: "Symbol9",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
      {
        image: "../public/coin.png",
        name: "Name10",
        symbol: "Symbol10",
        address: "0x3Af9E6986077D98d5cC492046460F8FCc629DF31",
        link: "https://etherscan.io/address/",
      },
    ]);
  };

  const toast = useToast();

  useEffect(() => tempMyToken(), []);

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

  return (
    <Flex
      w="100%"
      h="85vh"
      p={4}
      justifyContent="center"
      alignItems="center"
      my={8}
      mt={12}
      maxH="100vh"
      color="white"
    >
      <Box
        w="80%"
        h="85vh"
        p={6}
        borderRadius="lg"
        bgColor="gray.900"
        boxShadow="lg"
        border="3px solid"
        borderColor="teal"
      >
        <Flex justifyContent="space-between" alignItems="center" mb={6}>
          <Text color="white" fontSize="2xl" fontWeight="bold">
            내 토큰
          </Text>
          <Search width="300px" placeholder="토큰 검색" />
        </Flex>
        <Divider mb={4} borderColor="gray.600" />
        <Grid
          templateColumns="repeat(2, 1fr)"
          gap={4}
          w="100%"
          mt={4}
          className="styled-scrollbar"
        >
          {myToken.map((v, i) => (
            <GridItem
              key={i}
              w="95%"
              bg="gray.800"
              display="flex"
              alignItems="center"
              borderRadius="md"
              border="1px"
              borderColor="white"
              m={2}
            >
              <Button
                w="100%"
                h="100%"
                bg="gray.800"
                border="none"
                display="flex"
                alignItems="center"
                justifyContent="flex-start"
                p={4}
                _hover={{ bgColor: "gray.700" }}
              >
                <Image src={v.image} alt="coin" w="70px" m={4} />
                <Flex flexDir="column">
                  <Flex>
                    <Text color="white" fontWeight="bold" fontSize="24px">
                      {v.name} ({v.symbol})
                    </Text>
                  </Flex>
                  <Flex alignItems="center" gap={1}>
                    <Text color="teal" fontWeight="bold" fontSize="20px">
                      {`${v.address.substring(0, 8)}...${v.address.substring(
                        v.address.length - 8
                      )}`}
                    </Text>
                    <IconButton
                      size="md"
                      colorScheme="teal"
                      variant="ghost"
                      aria-label="Copy Address"
                      icon={<TbCopy />}
                      onClick={() => handleCopyAddress(v.address)}
                    />
                    <Link href={v.link.concat(v.address)} isExternal>
                      <IconButton
                        aria-label="Open Link"
                        icon={<TbExternalLink />}
                        size="md"
                        colorScheme="teal"
                        variant="ghost"
                      />
                    </Link>
                  </Flex>
                </Flex>
              </Button>
            </GridItem>
          ))}
        </Grid>
      </Box>
    </Flex>
  );
};

export default MyPage;
