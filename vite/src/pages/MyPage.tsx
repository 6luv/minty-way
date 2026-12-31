import {
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  LinkBox,
  LinkOverlay,
  Text,
} from "@chakra-ui/react";
import PageBox from "../components/PageBox";
import { FC, useState } from "react";
import { truncateAddress } from "../utils/formatting";
import useToastNotification from "../hooks/useToastNotification";
import { CopyAddressButton, ExternalLinkButton } from "../utils/iconButtons";
import { Link, useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";
import { useWalletTokens } from "../hooks/useApi";
import SearchInput from "../components/SearchInput";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";
import { formatAmount } from "../utils/formatAmount";

const MyPage: FC = () => {
  const { showToast } = useToastNotification();
  const { wallet, openWalletModal } = useOutletContext<OutletContext>();
  const [query, setQuery] = useState<string>("");

  const { data, error, retry } = useWalletTokens();
  const text = query.trim().toLowerCase();
  const tokens = data?.items.filter((token) =>
    [token.name, token.symbol, token.address].some((value) =>
      value.toLowerCase().includes(text)
    )
  );

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    showToast(
      "주소 복사됨",
      "컨트랙트 주소가 클립보드에 복사되었습니다.",
      "success"
    );
  };

  return (
    <PageBox>
      {wallet?.kind !== "sample" ? (
        <Flex
          flexDir="column"
          gap={6}
          justifyContent="center"
          alignItems="center"
          w="full"
          minH="60vh"
        >
          <Text
            color="white"
            fontWeight="bold"
            fontSize={{ base: "20px", lg: "28px" }}
            textAlign="center"
          >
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
          <Flex
            justifyContent="space-between"
            alignItems="center"
            flexWrap="wrap"
            gap={4}
            mb={6}
          >
            <Text color="white" fontSize="2xl" fontWeight="bold">
              내 토큰
            </Text>
            <SearchInput
              onSearch={setQuery}
              width={{ base: "full", md: "300px" }}
              placeholder="토큰 검색"
            />
          </Flex>
          <Divider mb={4} borderColor="gray.600" />
          <Grid
            templateColumns={{ base: "1fr", xl: "repeat(2, 1fr)" }}
            gap={4}
            w="100%"
            mt={4}
          >
            {tokens?.map((v) => (
              <GridItem
                key={v.address}
                minW={0}
                bg="backgroundColor"
                display="flex"
                alignItems="center"
                borderRadius="md"
                border="1px"
                borderColor="white"
              >
                <LinkBox
                  w="100%"
                  h="auto"
                  flexWrap={{ base: "wrap", md: "nowrap" }}
                  bg="backgroundColor"
                  display="flex"
                  alignItems="center"
                  justifyContent="flex-start"
                  p={4}
                  _hover={{ bgColor: "hoverColor" }}
                  borderRadius="md"
                  fontWeight="semibold"
                  lineHeight="1.2"
                  whiteSpace="nowrap"
                >
                  <TokenImage
                    src={v.imageUrl}
                    alt="coin"
                    w="70px"
                    h="70px"
                    m={{ base: 2, "2xl": 4 }}
                    flexShrink={0}
                    borderRadius="full"
                    border="3px solid"
                    borderColor="teal"
                    objectFit="cover"
                  />
                  <Flex flexDir="column" minW={0}>
                    <Flex>
                      <LinkOverlay
                        as={Link}
                        to={`/token/${v.address}`}
                        color="white"
                        fontWeight="bold"
                        fontSize="24px"
                        whiteSpace="normal"
                        wordBreak="break-word"
                      >
                        {v.name}
                      </LinkOverlay>
                    </Flex>
                    <Flex alignItems="center" gap={2} mt={2}>
                      <Text color="teal" fontWeight="bold" fontSize="20px">
                        {truncateAddress(v.address)}
                      </Text>
                      <Flex gap={2} position="relative" zIndex={1}>
                        <CopyAddressButton
                          address={v.address}
                          size="sm"
                          onCopy={handleCopyAddress}
                        />
                        <ExternalLinkButton size="sm" />
                      </Flex>
                    </Flex>
                  </Flex>
                  <Flex
                    flex={1}
                    minW="120px"
                    justifyContent="end"
                    alignSelf="flex-end"
                  >
                    <Text
                      color="white"
                      textAlign="end"
                      mb={1}
                      whiteSpace="normal"
                      wordBreak="break-word"
                    >
                      {formatAmount(v.balance, v.decimals)} {v.symbol}
                    </Text>
                  </Flex>
                </LinkBox>
              </GridItem>
            ))}
          </Grid>
          {!tokens?.length && (
            <StatusMessage
              error={error}
              onRetry={retry}
              emptyText={
                data && (text ? "검색 결과가 없습니다." : "보유한 토큰이 없습니다.")
              }
            />
          )}
        </>
      )}
    </PageBox>
  );
};

export default MyPage;
