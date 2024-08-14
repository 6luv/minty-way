import {
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  Image,
  Text,
  Box,
} from "@chakra-ui/react";
import { FC } from "react";
import Search from "../components/Search";
import { truncateAddress } from "../utils/formatting";
import useToastNotification from "../hooks/useToastNotification";
import dummyData from "../data/dummyData.json";
import { CopyAddressButton, ExternalLinkButton } from "../utils/iconButtons";
import { useNavigate } from "react-router-dom";

const MyPage: FC = () => {
  const { showToast } = useToastNotification();
  const navigate = useNavigate();

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    showToast(
      "주소 복사됨",
      "컨트랙트 주소가 클립보드에 복사되었습니다.",
      "success"
    );
  };

  const onClickToken = (token: IToken) => {
    navigate(`/token/${token.contractAddress}`, { state: token });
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
        h="82vh"
        p={6}
        borderRadius="lg"
        bgColor="boxColor"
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
          {dummyData.map((v, i) => (
            <GridItem
              key={i}
              w="95%"
              bg="backgroundColor"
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
                bg="backgroundColor"
                border="none"
                display="flex"
                alignItems="center"
                justifyContent="flex-start"
                p={4}
                _hover={{ bgColor: "hoverColor" }}
                onClick={() => onClickToken(v)}
              >
                <Image
                  src={v.imageUrl}
                  alt="coin"
                  w="70px"
                  m={4}
                  borderRadius="full"
                />
                <Flex flexDir="column">
                  <Flex>
                    <Text color="white" fontWeight="bold" fontSize="24px">
                      {v.tokenName} (symbol)
                    </Text>
                  </Flex>
                  <Flex alignItems="center" gap={2} mt={2}>
                    <Text color="teal" fontWeight="bold" fontSize="20px">
                      {truncateAddress(v.contractAddress)}
                    </Text>
                    <CopyAddressButton
                      address={v.contractAddress}
                      size="sm"
                      onCopy={handleCopyAddress}
                    />
                    <ExternalLinkButton href={v.link} size="sm" />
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
