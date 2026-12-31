import { Divider, Flex, Grid, GridItem, Text } from "@chakra-ui/react";
import PageBox from "../components/PageBox";
import { FC, useState } from "react";
import { useNavigate } from "react-router-dom";
import { withQuery } from "../api/client";
import { LaunchpadSummary, List } from "../api/types";
import { useApi } from "../hooks/useApi";
import LaunchpadTimerText from "../components/LaunchpadTimerText";
import SearchInput from "../components/SearchInput";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";

const Launchpad: FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState<string>("");
  const { data, error, retry } = useApi<List<LaunchpadSummary>>(
    withQuery("/launchpads", query)
  );

  return (
    <PageBox>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={4}
        mb={6}
      >
        <Text fontSize="2xl" fontWeight="bold">
          런치패드
        </Text>
        <SearchInput
          onSearch={setQuery}
          width={{ base: "full", md: "300px" }}
          placeholder="런치패드 검색"
        />
      </Flex>
      <Divider mb={4} borderColor="gray.600" />
      {data && data.items.length > 0 ? (
        <Grid
          templateColumns={{
            base: "1fr",
            md: "repeat(2, 1fr)",
            xl: "repeat(3, 1fr)",
          }}
          gap={{ base: 4, "2xl": 8 }}
        >
          {data.items.map((launchpad) => (
            <GridItem key={launchpad.tokenAddress} minW={0}>
              <Flex
                flexDir="column"
                bgColor="boxColor"
                p={4}
                borderRadius="lg"
                alignItems="center"
                cursor="pointer"
                border="2px solid"
                borderColor="white"
                onClick={() =>
                  navigate(`/launchpad-detail/${launchpad.tokenAddress}`)
                }
                _hover={{ bgColor: "gray.800", borderColor: "teal" }}
              >
                <TokenImage
                  src={launchpad.imageUrl}
                  alt={launchpad.name}
                  w="full"
                  h={{ base: "180px", "2xl": "200px" }}
                  objectFit="cover"
                  borderRadius="lg"
                  mb={4}
                />
                <Text
                  fontWeight="bold"
                  fontSize={{ base: "24px", "2xl": "28px" }}
                  textAlign="center"
                  maxW="full"
                  wordBreak="break-word"
                >
                  {launchpad.name}
                </Text>
                <LaunchpadTimerText schedule={launchpad.schedule} />
              </Flex>
            </GridItem>
          ))}
        </Grid>
      ) : (
        <StatusMessage
          error={error}
          onRetry={retry}
          emptyText={data && "검색 결과가 없습니다."}
        />
      )}
    </PageBox>
  );
};

export default Launchpad;
