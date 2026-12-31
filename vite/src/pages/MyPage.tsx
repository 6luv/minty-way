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
import { FC, useState } from "react";
import { truncateAddress } from "../utils/formatting";
import useToastNotification from "../hooks/useToastNotification";
import { CopyAddressButton, ExternalLinkButton } from "../utils/iconButtons";
import { useNavigate, useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";
import SearchMy from "../components/SearchMy";

const noTokens: IToken[] = [];

const MyPage: FC = () => {
  const { showToast } = useToastNotification();
  const navigate = useNavigate();
  const { wallet, openWalletModal } = useOutletContext<OutletContext>();
  // TODO(US2): 샘플 지갑의 보유 토큰을 API로 불러온다. 본인 지갑 주소는 보내지 않는다.
  const tokens = noTokens;
  const [filteredData, setFilteredData] = useState<IToken[]>([]);

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    showToast(
      "주소 복사됨",
      "컨트랙트 주소가 클립보드에 복사되었습니다.",
      "success"
    );
  };

  const onClickToken = (token: IToken) => {
    navigate(`/token/${token.tokenInfo.token_address}`, { state: token });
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
        {wallet?.kind !== "sample" ? (
          <Flex
            flexDir="column"
            gap={6}
            justifyContent="center"
            alignItems="center"
            w="full"
            h="full"
          >
            <Text color="white" fontWeight="bold" fontSize="28px">
              {wallet
                ? "보유한 샘플 토큰이 없습니다."
                : "지갑을 연결하면 보유한 토큰을 볼 수 있습니다."}
            </Text>
            {wallet && (
              <Text color="gray.400" fontSize="18px">
                샘플 지갑으로 연결하면 샘플 토큰을 볼 수 있습니다.
              </Text>
            )}
            <Button
              bgColor="teal"
              _hover={{ bgColor: "teal.400" }}
              onClick={openWalletModal}
            >
              <Text color="white" fontWeight="bold">
                {wallet ? "다른 지갑 연결" : "지갑 연결"}
              </Text>
            </Button>
          </Flex>
        ) : (
          <>
            <Flex justifyContent="space-between" alignItems="center" mb={6}>
              <Text color="white" fontSize="2xl" fontWeight="bold">
                내 토큰
              </Text>
              <SearchMy
                tokens={tokens}
                filteredData={filteredData}
                setFilteredData={setFilteredData}
                width="300px"
                placeholder="토큰 검색"
              />
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Grid
              templateColumns="repeat(2, 1fr)"
              gap={0}
              w="100%"
              mt={4}
              className="styled-scrollbar"
            >
              {(filteredData && filteredData.length > 0
                ? filteredData
                : tokens
              ).map((v, i) => (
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
                      src={v.tokenInfo.logo}
                      alt="coin"
                      w="70px"
                      h="70px"
                      m={4}
                      borderRadius="full"
                      border="3px solid"
                      borderColor="teal"
                      objectFit="cover"
                    />
                    <Flex flexDir="column">
                      <Flex>
                        <Text color="white" fontWeight="bold" fontSize="24px">
                          {v.tokenInfo.name}
                        </Text>
                      </Flex>
                      <Flex alignItems="center" gap={2} mt={2}>
                        <Text color="teal" fontWeight="bold" fontSize="20px">
                          {truncateAddress(v.tokenInfo.token_address)}
                        </Text>
                        <CopyAddressButton
                          address={v.tokenInfo.token_address}
                          size="sm"
                          onCopy={handleCopyAddress}
                        />
                        <ExternalLinkButton
                          href={v.tokenInfo.token_address}
                          size="sm"
                        />
                      </Flex>
                    </Flex>
                    <Flex w="full" justifyContent="end" alignSelf="flex-end">
                      <Text color="white" textAlign="end" mb={1}>
                        {Number(v.tokenInfo.balance).toLocaleString()}{" "}
                        {v.tokenInfo.symbol}
                      </Text>
                    </Flex>
                  </Button>
                </GridItem>
              ))}
            </Grid>
          </>
        )}
      </Box>
    </Flex>
  );
};

export default MyPage;
