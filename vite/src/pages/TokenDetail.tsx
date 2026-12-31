import {
  Box,
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  Icon,
  IconButton,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import { FC } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import { TbCircleX, TbCircleCheck, TbArrowBigRight } from "react-icons/tb";
import {
  CopyAddressButton,
  ExternalLinkButton,
  ExternalRightArrowButton,
} from "../utils/iconButtons";
import { useApi } from "../hooks/useApi";
import { useWorkspace } from "../hooks/useWorkspace";
import { LaunchpadDetail, TokenDetail as Token } from "../api/types";
import useToastNotification from "../hooks/useToastNotification";
import HolderPieChart from "../components/HolderPieChart";
import HolderAreaChart from "../components/HolderAreaChart";
import { OutletContext } from "../components/Layout";
import CreateLaunchpadModal from "../components/CreateLaunchpadModal";
import LaunchpadTimer from "../components/LaunchpadTimer";
import { TbEdit } from "react-icons/tb";
import SocialLinkEditModal from "../components/SocialLinkEditModal";
import SocialLinks from "../components/SocialLinks";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";
import { formatAmount } from "../utils/formatAmount";

const TokenDetail: FC = () => {
  const { contractAddress = "" } = useParams();
  const { data, error, retry } = useApi<Token>(
    `/tokens/${encodeURIComponent(contractAddress)}`
  );

  if (!data) {
    return (
      <Flex w="100%" h="70vh">
        <StatusMessage
          error={error}
          onRetry={retry}
          listLink={{ to: "/permissions", label: "토큰 목록으로" }}
        />
      </Flex>
    );
  }

  return <TokenContent token={data} />;
};

const TokenContent: FC<{ token: Token }> = ({ token }) => {
  const { showToast } = useToastNotification();
  const { wallet } = useOutletContext<OutletContext>();
  const { isSample } = useWorkspace();
  const {
    isOpen: isLaunchpadModalOpen,
    onOpen: onLaunchpadModalOpen,
    onClose: onLaunchpadModalClose,
  } = useDisclosure();
  const {
    isOpen: isSocialLinkModalOpen,
    onOpen: onSocialLinkModalOpen,
    onClose: onSocialLinkModalClose,
  } = useDisclosure();
  const launchpad = useApi<LaunchpadDetail>(
    token.hasLaunchpad ? `/launchpads/${token.address}` : null
  );

  const totalSupply = formatAmount(token.totalSupply, token.decimals);
  const isOwner = token.ownerAddress === wallet?.address;
  const held = token.holders.find(({ address }) => address === wallet?.address);

  const permissionTypeMap: { [key: string]: string } = {
    mintable: "발행 권한",
    burnable: "소각 권한",
    freezable: "동결 권한",
    blacklistable: "블랙리스트 권한",
    recoverable: "복구 권한",
    ownerChangeable: "오너 변경",
  };

  const handleCopyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    showToast(
      "주소 복사됨",
      "컨트랙트 주소가 클립보드에 복사되었습니다.",
      "success"
    );
  };

  return (
    <>
      <Flex
        flexDir={{ base: "column", lg: "row" }}
        justifyContent="center"
        alignItems={{ base: "stretch", lg: "flex-start" }}
        maxW="1500px"
        mx="auto"
        px={{ base: 3, lg: 6 }}
        py={{ base: 4, lg: 8 }}
        color="white"
        gap={{ base: 4, "2xl": 8 }}
      >
        <Flex
          flex={1}
          minW={0}
          borderRadius="lg"
          bgColor="boxColor"
          boxShadow="lg"
          border="3px solid"
          borderColor="teal"
          flexDir="column"
          position="relative"
          mt={12}
        >
          <Flex
            flexDir="column"
            justifyContent="center"
            alignItems="center"
            position="relative"
          >
            <TokenImage
              position="absolute"
              top={-12}
              src={token.imageUrl}
              alt={token.name}
              border="4px"
              borderColor="teal"
              borderRadius="full"
              w="120px"
              h="120px"
              bgColor="backgroundColor"
              objectFit="cover"
            />
            <Text
              fontWeight="bold"
              fontSize="24px"
              mt={20}
              px={4}
              textAlign="center"
              wordBreak="break-word"
            >
              {token.name}
            </Text>
            <Text
              fontWeight="bold"
              fontSize="18px"
              px={4}
              textAlign="center"
              wordBreak="break-word"
            >
              {held && `${formatAmount(held.balance, token.decimals)} `}
              {token.symbol}
            </Text>
          </Flex>
          <Flex position="absolute" top={4} right={{ base: 3, xl: 8 }} gap={2}>
            <IconButton
              aria-label="Open Edit"
              icon={<TbEdit size="20px" />}
              size="md"
              variant="ghost"
              borderColor="teal"
              border="1px"
              colorScheme="teal"
              isDisabled={isSample && !isOwner}
              onClick={onSocialLinkModalOpen}
            />
            <ExternalLinkButton size="md" />
          </Flex>
          <Flex
            gap={2}
            justifyContent="center"
            mt={{ base: 3, md: 0 }}
            position={{ base: "static", md: "absolute" }}
            top={4}
            left={{ base: 3, xl: 8 }}
          >
            <SocialLinks links={token.socialLinks} size="md" />
          </Flex>
          <Divider mt={4} borderColor="gray.600" />
          <Flex flexDir="column" gap={4} p={{ base: 4, "2xl": 8 }}>
            <Box
              w="100%"
              bgColor="gray.800"
              p={4}
              border="2px"
              borderColor="teal"
              borderRadius="md"
              mt={4}
            >
              <Text fontWeight="bold" fontSize="20px" mb={2}>
                토큰 주소
              </Text>
              <Flex alignItems="center" justifyContent="space-between" gap={2}>
                <Text
                  fontWeight="bold"
                  fontSize={{ base: "16px", xl: "18px", "2xl": "24px" }}
                  wordBreak="break-all"
                >
                  {token.address}
                </Text>
                <CopyAddressButton
                  address={token.address}
                  size="sm"
                  onCopy={handleCopyAddress}
                />
              </Flex>
            </Box>
            <Box
              w="100%"
              bgColor="gray.800"
              p={4}
              border="2px"
              borderColor="teal"
              borderRadius="md"
              mt={4}
            >
              <Text fontWeight="bold" fontSize="20px" mb={2}>
                Owner 주소
              </Text>
              <Flex alignItems="center" justifyContent="space-between" gap={2}>
                <Text
                  fontWeight="bold"
                  fontSize={{ base: "16px", xl: "18px", "2xl": "24px" }}
                  wordBreak="break-all"
                >
                  {token.ownerAddress}
                </Text>
                <CopyAddressButton
                  address={token.ownerAddress}
                  size="sm"
                  onCopy={handleCopyAddress}
                />
              </Flex>
            </Box>
            <Grid
              templateColumns={{
                base: "1fr",
                md: "repeat(2, 1fr)",
                "2xl": "repeat(3, 1fr)",
              }}
              gap={4}
              mt={4}
            >
              <GridItem
                colSpan={{ base: 1, md: 2, "2xl": 1 }}
                display="flex"
                flexDir={{ base: "row", "2xl": "column" }}
                gap={4}
              >
                <Flex
                  flexDir="column"
                  justifyContent="center"
                  flex={1}
                  minW={0}
                  bgColor="gray.800"
                  p={4}
                  border="2px"
                  borderColor="teal"
                  borderRadius="md"
                >
                  <Text fontWeight="bold" fontSize="20px" mb={2}>
                    발행량
                  </Text>
                  <Text
                    fontWeight="bold"
                    fontSize={{ base: "18px", md: "24px" }}
                    wordBreak="break-word"
                  >
                    {totalSupply}
                  </Text>
                </Flex>
                <Flex
                  flexDir="column"
                  justifyContent="center"
                  flex={1}
                  minW={0}
                  bgColor="gray.800"
                  p={4}
                  border="2px"
                  borderColor="teal"
                  borderRadius="md"
                >
                  <Text fontWeight="bold" fontSize="20px" mb={2}>
                    최대 발행량
                  </Text>
                  <Text
                    fontWeight="bold"
                    fontSize={{ base: "18px", md: "24px" }}
                    wordBreak="break-word"
                  >
                    {token.kind === "meme" ? totalSupply : "제한 없음"}
                  </Text>
                </Flex>
              </GridItem>
              <Box
                minW={0}
                bgColor="gray.800"
                p={4}
                border="2px"
                borderColor="teal"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px" mb={2}>
                  홀더 비율
                </Text>
                <HolderPieChart
                  holders={token.holders}
                  decimals={token.decimals}
                />
              </Box>
              <Box
                minW={0}
                bgColor="gray.800"
                p={4}
                border="2px"
                borderColor="teal"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px" mb={2}>
                  홀더 수
                </Text>
                <Flex w="full" h="200px">
                  <HolderAreaChart />
                </Flex>
              </Box>
            </Grid>
          </Flex>
        </Flex>
        <Flex
          flexDir="column"
          flexShrink={0}
          w={{ base: "full", lg: "290px", xl: "330px", "2xl": "420px" }}
          gap={{ base: 4, "2xl": 6 }}
          mt={{ base: 0, lg: 12 }}
        >
          <Flex
            minH={{ base: "240px", "2xl": "330px" }}
            p={4}
            borderRadius="lg"
            bgColor="boxColor"
            boxShadow="lg"
            border="3px solid"
            borderColor="teal"
            flexDir="column"
          >
            <Flex alignItems="center" justifyContent="space-between" mb={4}>
              <Text fontSize="24px" fontWeight="bold">
                런치패드
              </Text>
              {token.hasLaunchpad && (
                <IconButton
                  as={Link}
                  to={`/launchpad-detail/${token.address}`}
                  aria-label="Open Launchpad"
                  icon={<TbArrowBigRight size="20px" />}
                  variant="ghost"
                  borderColor="teal"
                  border="1px"
                  size="md"
                  colorScheme="teal"
                />
              )}
            </Flex>
            <Divider borderColor="gray.600" />
            <Flex
              flexDir="column"
              flex={1}
              gap={8}
              justifyContent="center"
              alignItems="center"
            >
              {launchpad.data ? (
                <LaunchpadTimer schedule={launchpad.data.schedule} />
              ) : token.hasLaunchpad ? (
                <StatusMessage
                  error={launchpad.error}
                  onRetry={launchpad.retry}
                />
              ) : (
                <Flex flexDir="column" alignItems="center" gap={4}>
                  <Text fontSize="28px" fontWeight="bold">
                    미진행
                  </Text>
                  {isOwner && (
                    <Button
                      bgColor="teal"
                      _hover={{ bgColor: "teal.400" }}
                      onClick={onLaunchpadModalOpen}
                    >
                      <Text
                        fontSize="28px"
                        fontWeight="bold"
                        color="white"
                        p={4}
                      >
                        런치패드 생성
                      </Text>
                    </Button>
                  )}
                </Flex>
              )}
            </Flex>
          </Flex>
          <Flex
            minH={{ base: "240px", "2xl": "330px" }}
            p={4}
            borderRadius="lg"
            bgColor="boxColor"
            boxShadow="lg"
            border="3px solid"
            borderColor="teal"
            flexDir="column"
            justifyContent="space-between"
          >
            <Flex flexDir="column">
              <Flex alignItems="center" justifyContent="space-between" mb={4}>
                <Text fontSize="24px" fontWeight="bold">
                  토큰 권한
                </Text>
                {isOwner && (
                  <ExternalRightArrowButton
                    href={`${window.location.origin}/permissions`}
                    size="md"
                  />
                )}
              </Flex>
              <Divider borderColor="gray.600" />
            </Flex>
            <Grid
              templateColumns="repeat(2, 1fr)"
              borderRadius="md"
              flex={1}
              mt={4}
              gap={{ base: 2, "2xl": 4 }}
            >
              {Object.entries(token.permissions).map(([key, value]) => (
                <GridItem
                  key={key}
                  border="2px"
                  borderColor="teal"
                  borderRadius="md"
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                  flexDir="column"
                  py={3}
                >
                  <Flex alignItems="center" gap={2}>
                    <Text
                      fontSize={{ base: "16px", "2xl": "22px" }}
                      fontWeight="bold"
                      whiteSpace="nowrap"
                    >
                      {permissionTypeMap[key]}
                    </Text>
                  </Flex>
                  <Flex justifyContent="center" alignItems="center" gap={2}>
                    <Icon
                      as={value ? TbCircleX : TbCircleCheck}
                      color={value ? "red.400" : "green.400"}
                      boxSize="24px"
                    />
                    <Text
                      fontSize={{ base: "14px", "2xl": "20px" }}
                      fontWeight="bold"
                    >
                      {value ? "권한 있음" : "권한 없음"}
                    </Text>
                  </Flex>
                </GridItem>
              ))}
            </Grid>
          </Flex>
        </Flex>
      </Flex>
      {/* 열 때마다 현재 값으로 새로 시작한다. */}
      {isLaunchpadModalOpen && (
        <CreateLaunchpadModal
          onClose={onLaunchpadModalClose}
          token={token}
          balance={held?.balance ?? "0"}
        />
      )}
      {isSocialLinkModalOpen && (
        <SocialLinkEditModal
          onClose={onSocialLinkModalClose}
          tokenAddress={token.address}
          links={token.socialLinks}
        />
      )}
    </>
  );
};

export default TokenDetail;
