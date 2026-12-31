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
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { TbCircleX, TbCircleCheck, TbArrowBigRight } from "react-icons/tb";
import {
  CopyAddressButton,
  ExternalLinkButton,
  ExternalRightArrowButton,
} from "../utils/iconButtons";
import { useApi } from "../api/client";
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
    `/api/tokens/${encodeURIComponent(contractAddress)}`
  );

  if (!data) {
    return (
      <Flex w="100%" h="85vh">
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
  const navigate = useNavigate();
  const launchpad = useApi<LaunchpadDetail>(
    token.hasLaunchpad ? `/api/launchpads/${token.address}` : null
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
        w="100%"
        h="85vh"
        p={4}
        justifyContent="center"
        alignItems="center"
        my={8}
        mt={12}
        maxH="100vh"
        color="white"
        gap={8}
      >
        <Flex
          w="50%"
          h="82vh"
          borderRadius="lg"
          bgColor="boxColor"
          boxShadow="lg"
          border="3px solid"
          borderColor="teal"
          flexDir="column"
          position="relative"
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
            <Text fontWeight="bold" fontSize="24px" mt={20}>
              {token.name}
            </Text>
            <Text fontWeight="bold" fontSize="18px">
              {held && `${formatAmount(held.balance, token.decimals)} `}
              {token.symbol}
            </Text>
          </Flex>
          <Flex position="absolute" top={4} right={8} gap={2}>
            <IconButton
              aria-label="Open Edit"
              icon={<TbEdit size="20px" />}
              size="md"
              variant="ghost"
              borderColor="teal"
              border="1px"
              colorScheme="teal"
              onClick={onSocialLinkModalOpen}
            />
            <ExternalLinkButton size="md" />
          </Flex>
          <Flex
            gap={2}
            justifyContent="end"
            mr={8}
            position="absolute"
            top={4}
            left={8}
          >
            <SocialLinks links={token.socialLinks} size="md" />
          </Flex>
          <Divider mt={4} borderColor="gray.600" />
          <Flex
            flexDir="column"
            h="100%"
            alignItems="center"
            justifyContent="center"
            gap={4}
            p={8}
          >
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
              <Flex alignItems="center" justifyContent="space-between">
                <Text fontWeight="bold" fontSize="24px">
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
              <Flex alignItems="center" justifyContent="space-between">
                <Text fontWeight="bold" fontSize="24px">
                  {token.ownerAddress}
                </Text>
                <CopyAddressButton
                  address={token.ownerAddress}
                  size="sm"
                  onCopy={handleCopyAddress}
                />
              </Flex>
            </Box>
            <Flex gap={6} alignItems="center">
              <Flex flexDir="column" gap={1}>
                <Flex
                  flexDir="column"
                  justifyContent="center"
                  w="270px"
                  h="125px"
                  bgColor="gray.800"
                  p={4}
                  border="2px"
                  borderColor="teal"
                  borderRadius="md"
                  mt={4}
                >
                  <Text fontWeight="bold" fontSize="20px" mb={2}>
                    발행량
                  </Text>
                  <Text fontWeight="bold" fontSize="24px">
                    {totalSupply}
                  </Text>
                </Flex>
                <Flex
                  flexDir="column"
                  justifyContent="center"
                  w="270px"
                  h="125px"
                  bgColor="gray.800"
                  p={4}
                  border="2px"
                  borderColor="teal"
                  borderRadius="md"
                  mt={4}
                >
                  <Text fontWeight="bold" fontSize="20px" mb={2}>
                    최대 발행량
                  </Text>
                  <Text fontWeight="bold" fontSize="24px">
                    {token.kind === "meme"
                      ? totalSupply
                      : "제한 없음"}
                  </Text>
                </Flex>
              </Flex>
              <Box
                w="270px"
                h="fit-content"
                bgColor="gray.800"
                p={4}
                border="2px"
                borderColor="teal"
                borderRadius="md"
                mt={4}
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
                w="270px"
                h="fit-content"
                bgColor="gray.800"
                p={4}
                border="2px"
                borderColor="teal"
                borderRadius="md"
                mt={4}
              >
                <Text fontWeight="bold" fontSize="20px" mb={2}>
                  홀더 수 (예시)
                </Text>
                <Flex w="full" h="200px">
                  <HolderAreaChart />
                </Flex>
              </Box>
            </Flex>
          </Flex>
        </Flex>
        <Flex flexDir="column" w="25%" gap={6}>
          <Flex
            h="40vh"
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
                <Button
                  w="10px"
                  h="fit-content"
                  bgColor="transparent"
                  onClick={() => navigate(`/launchpad-detail/${token.address}`)}
                >
                  <IconButton
                    aria-label="Open Website"
                    icon={<TbArrowBigRight size="20px" />}
                    variant="ghost"
                    borderColor="teal"
                    border="1px"
                    size="md"
                    colorScheme="teal"
                  />
                </Button>
              )}
            </Flex>
            <Divider borderColor="gray.600" />
            <Flex
              flexDir="column"
              h="100%"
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
            h="40vh"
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
              h="full"
              gap={4}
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
                >
                  <Flex alignItems="center" gap={2}>
                    <Text fontSize="24px" fontWeight="bold" color="white">
                      {permissionTypeMap[key]}
                    </Text>
                  </Flex>
                  <Flex justifyContent="center" alignItems="center" gap={2}>
                    <Icon
                      as={value ? TbCircleX : TbCircleCheck}
                      color={value ? "red.400" : "green.400"}
                      boxSize="24px"
                    />
                    <Text fontSize="20px" fontWeight="bold" color="white">
                      {value ? "권한 있음" : "권한 없음"}
                    </Text>
                  </Flex>
                </GridItem>
              ))}
            </Grid>
          </Flex>
        </Flex>
      </Flex>
      <CreateLaunchpadModal
        isOpen={isLaunchpadModalOpen}
        onClose={onLaunchpadModalClose}
        token={token}
      />
      <SocialLinkEditModal
        isOpen={isSocialLinkModalOpen}
        onClose={onSocialLinkModalClose}
        links={token.socialLinks}
      />
    </>
  );
};

export default TokenDetail;
