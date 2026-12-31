import {
  Box,
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  Input,
  Step,
  StepDescription,
  StepIcon,
  StepIndicator,
  StepNumber,
  Stepper,
  StepStatus,
  StepTitle,
  Text,
  Tooltip,
} from "@chakra-ui/react";
import { FC, useState } from "react";
import { useParams } from "react-router-dom";
import { sendToWorkspace } from "../api/client";
import { LaunchpadDetail as Launchpad, Participation } from "../api/types";
import { CopyAddressButton } from "../utils/iconButtons";
import LaunchpadTimer from "../components/LaunchpadTimer";
import SocialLinks from "../components/SocialLinks";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";
import { formatAmount } from "../utils/formatAmount";
import { formatDateInKorean } from "../utils/formatDateInKorean";
import useToastNotification from "../hooks/useToastNotification";
import { useApi } from "../hooks/useApi";
import { useWorkspace } from "../hooks/useWorkspace";
import { useWorkspaceAction } from "../hooks/useWorkspaceAction";
import { useLaunchpadTimer } from "../hooks/useLaunchpadTimer";
import { QuestionOutlineIcon } from "@chakra-ui/icons";

const LaunchpadDetail: FC = () => {
  const { tokenAddress = "" } = useParams();
  const { data, error, retry, isRefreshing } = useApi<Launchpad>(
    `/launchpads/${encodeURIComponent(tokenAddress)}`
  );

  if (!data) {
    return (
      <Flex w="100%" h="70vh">
        <StatusMessage
          error={error}
          onRetry={retry}
          listLink={{ to: "/launchpad", label: "런치패드 목록으로" }}
        />
      </Flex>
    );
  }

  return <LaunchpadContent launchpad={data} isRefreshing={isRefreshing} />;
};

interface LaunchpadContentProps {
  launchpad: Launchpad;
  isRefreshing: boolean;
}

const LaunchpadContent: FC<LaunchpadContentProps> = ({
  launchpad,
  isRefreshing,
}) => {
  const { schedule } = launchpad;
  const { showToast } = useToastNotification();
  const { isSample } = useWorkspace();
  const { run, isPending } = useWorkspaceAction();
  // 결과가 화면에 보일 때까지 버튼을 막는다.
  const isLoading = isPending || isRefreshing;
  const { phase, step } = useLaunchpadTimer(schedule);
  const [ticketAmount, setTicketAmount] = useState<string>("");

  const {
    subscribed,
    ticketCount,
    ticketLimit,
  }: Participation = launchpad.participation ?? {
    subscribed: false,
    ticketCount: 0,
    ticketLimit: 30,
  };
  const remainingTickets = ticketLimit - ticketCount;
  const path = `/launchpads/${launchpad.tokenAddress}`;

  const onClickSubscribe = () =>
    run(() => sendToWorkspace("POST", `${path}/subscription`));

  const onClickBuyTicket = () => {
    const text = ticketAmount.trim();
    const quantity = /^\d+$/.test(text) ? Number(text) : 0;

    if (isSample && remainingTickets === 0) {
      showToast(
        `티켓은 런치패드마다 ${ticketLimit}장까지 살 수 있습니다.`,
        "",
        "error"
      );
      return;
    }
    if (isSample && (quantity < 1 || quantity > remainingTickets)) {
      showToast(
        `티켓 수는 1부터 ${remainingTickets}까지의 정수로 입력해 주세요.`,
        "",
        "error"
      );
      return;
    }

    run(
      () => sendToWorkspace("POST", `${path}/tickets`, { quantity }),
      () => setTicketAmount("")
    );
  };

  const onClickMax = () => {
    setTicketAmount(String(remainingTickets));
  };

  const steps = [
    {
      title: "구독",
      StartTime: formatDateInKorean(schedule.subscriptionStartAt),
      EndTime: formatDateInKorean(schedule.subscriptionEndAt),
    },
    {
      title: "티켓 구매",
      StartTime: formatDateInKorean(schedule.ticketStartAt),
      EndTime: formatDateInKorean(schedule.ticketEndAt),
    },
    {
      title: "추첨",
      StartTime: formatDateInKorean(schedule.lotteryStartAt),
      EndTime: formatDateInKorean(schedule.lotteryEndAt),
    },
    {
      title: "토큰 분배",
      StartTime: formatDateInKorean(schedule.redemptionAt),
    },
  ];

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
      >
        <Flex
          w="100%"
          flexDir="column"
          justifyContent="center"
          alignItems="center"
        >
          <Stepper
            size={{ base: "md", "2xl": "lg" }}
            colorScheme="teal"
            index={step}
            w="full"
            p={4}
            display="grid"
            gridTemplateColumns={{ base: "1fr", sm: "repeat(2, 1fr)" }}
            gap={3}
          >
            {steps.map((step, index) => (
              <Step key={index}>
                <StepIndicator>
                  <StepStatus
                    complete={<StepIcon />}
                    incomplete={<StepNumber />}
                    active={<StepNumber />}
                  />
                </StepIndicator>
                <Box flexShrink="0">
                  <StepTitle>
                    <Text fontWeight="bold" color="white">
                      {step.title}
                    </Text>
                  </StepTitle>
                  <StepDescription>
                    <Text fontWeight="bold" color="white" fontSize="12px">
                      {step.StartTime}
                    </Text>
                    <Text fontWeight="bold" color="white" fontSize="12px">
                      {step.EndTime}
                    </Text>
                  </StepDescription>
                </Box>
              </Step>
            ))}
          </Stepper>
          <Divider borderColor="gray.600" />
        </Flex>
        <Flex
          flexDir="column"
          alignItems="center"
          gap={4}
          p={{ base: 4, "2xl": 8 }}
        >
          <TokenImage
            src={launchpad.imageUrl}
            alt={launchpad.name}
            w="full"
            h={{ base: "240px", md: "320px", "2xl": "420px" }}
            objectFit="cover"
            rounded="lg"
          />
          <Flex
            flexDir="column"
            justifyContent="space-between"
            w="full"
            gap={8}
          >
            <Flex justifyContent="space-between" mt={4}>
              <Text fontWeight="bold" fontSize="24px" wordBreak="break-word">
                {launchpad.name}
              </Text>
              <Flex gap={2}>
                <SocialLinks links={launchpad.socialLinks} size="sm" />
              </Flex>
            </Flex>
            <Text
              w="full"
              fontWeight="bold"
              fontSize="20px"
              whiteSpace="pre-wrap"
              wordBreak="break-word"
            >
              {launchpad.description}
            </Text>
          </Flex>
          <Divider my={4} borderColor="gray.600" />
          <Flex flexDir="column" w="full">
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
                  {launchpad.tokenAddress}
                </Text>
                <CopyAddressButton
                  address={launchpad.tokenAddress}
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
                  {launchpad.ownerAddress}
                </Text>
                <CopyAddressButton
                  address={launchpad.ownerAddress}
                  size="sm"
                  onCopy={handleCopyAddress}
                />
              </Flex>
            </Box>
          </Flex>
          <Grid w="full" templateColumns="repeat(2, minmax(0, 1fr))" gap={4} mt={4}>
            <GridItem
              border="3px solid"
              borderColor="gray.600"
              borderRadius="lg"
            >
              <Text fontWeight="bold" fontSize="18px" p={2}>
                블록체인 네트워크
              </Text>
              <Divider borderColor="gray.600" />
              <Text fontWeight="bold" fontSize="24px" textAlign="center" p={4}>
                샘플 데이터
              </Text>
            </GridItem>
            <GridItem
              border="3px solid"
              borderColor="gray.600"
              borderRadius="lg"
            >
              <Flex justifyContent="space-between" alignItems="center">
                <Text fontWeight="bold" fontSize="18px" p={2}>
                  총 발행량
                </Text>
                <Text fontWeight="bold" fontSize="18px" p={2} color="gray.500">
                  {launchpad.symbol}
                </Text>
              </Flex>
              <Divider borderColor="gray.600" />
              <Text
                fontWeight="bold"
                fontSize={{ base: "18px", md: "24px" }}
                textAlign="center"
                p={4}
                wordBreak="break-word"
              >
                {formatAmount(launchpad.totalSupply, launchpad.decimals)}
              </Text>
            </GridItem>
          </Grid>
        </Flex>
      </Flex>
      <Flex
        flexDir="column"
        flexShrink={0}
        w={{ base: "full", lg: "290px", xl: "330px", "2xl": "420px" }}
        gap={{ base: 4, "2xl": 6 }}
      >
        <Flex
          minH={{ base: "240px", lg: "312px", "2xl": "330px" }}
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
          </Flex>
          <Divider borderColor="gray.600" />
          <Flex
            flexDir="column"
            flex={1}
            gap={4}
            justifyContent="center"
            alignItems="center"
          >
            <LaunchpadTimer schedule={schedule} />
            {phase === "subscription" && (
              <Flex flexDir="column" gap={1}>
                {!subscribed && (
                  <Text color="#ffd700" fontWeight="bold" fontSize="20px">
                    -1,000 포인트
                  </Text>
                )}
                <Button
                  bgColor="teal"
                  _hover={{ bgColor: "teal.400" }}
                  isDisabled={subscribed}
                  isLoading={isLoading}
                  onClick={onClickSubscribe}
                >
                  <Text color="white" fontWeight="bold" fontSize="24px" p={2}>
                    {subscribed ? "구독 완료" : "구독"}
                  </Text>
                </Button>
              </Flex>
            )}
            {phase === "ticket" && (
              <Flex flexDir="column" alignItems="center" gap={4} w="full">
                <Text fontWeight="bold" fontSize="20px">
                  {ticketCount}장 보유
                </Text>
                <Flex w="full" gap={2}>
                  <Input
                    placeholder="티켓 수"
                    aria-label="티켓 수"
                    variant="filled"
                    bgColor="gray.700"
                    _hover={{ bgColor: "gray.600" }}
                    _placeholder={{ color: "gray.400" }}
                    _focus={{ bgColor: "gray.600", borderColor: "teal" }}
                    color="white"
                    value={ticketAmount}
                    onChange={(e) => setTicketAmount(e.target.value)}
                  />
                  {[
                    { label: "MAX", onClick: onClickMax },
                    { label: "구매", onClick: onClickBuyTicket },
                  ].map(({ label, onClick }) => (
                    <Button
                      key={label}
                      flexShrink={0}
                      bgColor="teal"
                      color="white"
                      _hover={{ bgColor: "teal.400" }}
                      isLoading={label === "구매" && isLoading}
                      onClick={onClick}
                    >
                      {label}
                    </Button>
                  ))}
                </Flex>
              </Flex>
            )}
          </Flex>
        </Flex>
        <Grid
          templateColumns="repeat(2, minmax(0, 1fr))"
          wordBreak="break-word"
          gap={{ base: 3, "2xl": 6 }}>
          <GridItem
            pb={4}
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Text
                fontWeight="bold"
                fontSize={{ base: "14px", "2xl": "18px" }}
                p={2}
              >
                토큰 당 가격
              </Text>
              <Text
                fontWeight="bold"
                fontSize={{ base: "14px", "2xl": "18px" }}
                p={2}
                color="gray.500"
              >
                ETH
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text
              fontWeight="bold"
              fontSize={{ base: "20px", "2xl": "24px" }}
              textAlign="center"
            >
              {formatAmount(launchpad.tokenPriceWei)}
            </Text>
          </GridItem>
          <GridItem
            pb={4}
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between">
              <Text
                fontWeight="bold"
                fontSize={{ base: "14px", "2xl": "18px" }}
                p={2}
              >
                토큰 풀
              </Text>
              <Flex alignSelf="center" p={2} color="gray.400">
                <Tooltip
                  label="나눠줄 토큰의 총량"
                  fontSize="xl"
                  border="3px solid"
                  borderColor="teal"
                  bgColor="backgroundColor"
                  rounded="md"
                  placement="top"
                  fontWeight="bold"
                >
                  <QuestionOutlineIcon />
                </Tooltip>
              </Flex>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text
              fontWeight="bold"
              fontSize={{ base: "20px", "2xl": "24px" }}
              textAlign="center"
            >
              {formatAmount(launchpad.tokenPool, launchpad.decimals)}
            </Text>
          </GridItem>
          <GridItem
            pb={4}
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Text
                fontWeight="bold"
                fontSize={{ base: "14px", "2xl": "18px" }}
                p={2}
              >
                티켓 당 가격
              </Text>
              <Text
                fontWeight="bold"
                fontSize={{ base: "14px", "2xl": "18px" }}
                p={2}
                color="gray.500"
              >
                ETH
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text
              fontWeight="bold"
              fontSize={{ base: "20px", "2xl": "24px" }}
              textAlign="center"
            >
              {formatAmount(launchpad.ticketPriceWei)}
            </Text>
          </GridItem>
          <GridItem
            pb={4}
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text
              fontWeight="bold"
              fontSize={{ base: "14px", "2xl": "18px" }}
              p={2}
            >
              당첨 티켓
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text
              fontWeight="bold"
              fontSize={{ base: "20px", "2xl": "24px" }}
              textAlign="center"
            >
              {launchpad.winningTickets.toLocaleString()}
            </Text>
          </GridItem>
          <GridItem
            pb={4}
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Text
                fontWeight="bold"
                fontSize={{ base: "14px", "2xl": "18px" }}
                p={2}
              >
                목표 모금액
              </Text>
              <Text
                fontWeight="bold"
                fontSize={{ base: "14px", "2xl": "18px" }}
                p={2}
                color="gray.500"
              >
                ETH
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text
              fontWeight="bold"
              fontSize={{ base: "20px", "2xl": "24px" }}
              textAlign="center"
            >
              {formatAmount(launchpad.targetAmountWei)}
            </Text>
          </GridItem>
          <GridItem
            pb={4}
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text
              fontWeight="bold"
              fontSize={{ base: "14px", "2xl": "18px" }}
              p={2}
            >
              참여자
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text
              fontWeight="bold"
              fontSize={{ base: "20px", "2xl": "24px" }}
              textAlign="center"
            >
              {launchpad.subscriberCount.toLocaleString()}
            </Text>
          </GridItem>
        </Grid>
      </Flex>
    </Flex>
  );
};

export default LaunchpadDetail;
