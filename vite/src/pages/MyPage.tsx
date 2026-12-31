import {
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  Text,
  Box,
} from "@chakra-ui/react";
import { FC, useState } from "react";
import { truncateAddress } from "../utils/formatting";
import useToastNotification from "../hooks/useToastNotification";
import { CopyAddressButton, ExternalLinkButton } from "../utils/iconButtons";
import { useNavigate, useOutletContext } from "react-router-dom";
import { OutletContext } from "../components/Layout";
import { useApi } from "../api/client";
import { List, WalletToken } from "../api/types";
import SearchInput from "../components/SearchInput";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";
import { formatAmount } from "../utils/formatAmount";

const MyPage: FC = () => {
  const { showToast } = useToastNotification();
  const navigate = useNavigate();
  const { wallet, openWalletModal } = useOutletContext<OutletContext>();
  const [query, setQuery] = useState<string>("");

  // 본인 지갑의 주소는 서버로 보내지 않는다.
  const { data, error, retry } = useApi<List<WalletToken>>(
    wallet?.kind === "sample" ? `/api/wallets/${wallet.address}/tokens` : null
  );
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
              <SearchInput
                onSearch={setQuery}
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
              {tokens?.map((v) => (
                <GridItem
                  key={v.address}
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
                    onClick={() => navigate(`/token/${v.address}`)}
                  >
                    <TokenImage
                      src={v.imageUrl}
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
                          {v.name}
                        </Text>
                      </Flex>
                      <Flex alignItems="center" gap={2} mt={2}>
                        <Text color="teal" fontWeight="bold" fontSize="20px">
                          {truncateAddress(v.address)}
                        </Text>
                        <CopyAddressButton
                          address={v.address}
                          size="sm"
                          onCopy={handleCopyAddress}
                        />
                        <ExternalLinkButton size="sm" />
                      </Flex>
                    </Flex>
                    <Flex w="full" justifyContent="end" alignSelf="flex-end">
                      <Text color="white" textAlign="end" mb={1}>
                        {formatAmount(v.balance, v.decimals)}{" "}
                        {v.symbol}
                      </Text>
                    </Flex>
                  </Button>
                </GridItem>
              ))}
            </Grid>
            {!tokens?.length && (
              <StatusMessage
                error={error}
                onRetry={retry}
                emptyText={data && "검색 결과가 없습니다."}
              />
            )}
          </>
        )}
      </Box>
    </Flex>
  );
};

export default MyPage;
