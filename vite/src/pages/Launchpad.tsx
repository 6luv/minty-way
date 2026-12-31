import { Box, Divider, Flex, Grid, GridItem, Text } from "@chakra-ui/react";
import { FC, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApi, withQuery } from "../api/client";
import { LaunchpadSummary, List } from "../api/types";
import LaunchpadTimerText from "../components/LaunchpadTimerText";
import SearchInput from "../components/SearchInput";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";

const Launchpad: FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState<string>("");
  const { data, error, retry } = useApi<List<LaunchpadSummary>>(
    withQuery("/api/launchpads", query)
  );

  return (
    <Flex
      w="100%"
      h="85vh"
      p={4}
      my={8}
      mt={12}
      maxH="100vh"
      flexDir="column"
      justifyContent="flex-start"
      alignItems="center"
      bgColor="backgroundColor"
      color="white"
    >
      <Box
        w="80%"
        h="85vh"
        p={6}
        borderRadius="lg"
        bg="boxColor"
        boxShadow="lg"
        border="3px solid"
        borderColor="teal"
      >
        <Flex justifyContent="space-between" alignItems="center" mb={6}>
          <Text fontSize="2xl" fontWeight="bold">
            런치패드
          </Text>
          <SearchInput
            onSearch={setQuery}
            width="300px"
            placeholder="런치패드 검색"
          />
        </Flex>
        <Divider mb={4} borderColor="gray.600" />
        {data && data.items.length > 0 ? (
          <Grid
            templateColumns="repeat(3, 1fr)"
            gap={8}
            justifyContent="center"
            alignItems="center"
            className="styled-scrollbar"
          >
            {data.items.map((launchpad) => (
              <GridItem key={launchpad.tokenAddress} w="100%" h="auto">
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
                    h="200px"
                    objectFit="cover"
                    borderRadius="lg"
                    mb={4}
                  />
                  <Text fontWeight="bold" fontSize="28px" textAlign="center">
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
      </Box>
    </Flex>
  );
};

export default Launchpad;
