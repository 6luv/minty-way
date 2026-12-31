import {
  Box,
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  Input,
  InputGroup,
  Step,
  StepDescription,
  StepIcon,
  StepIndicator,
  StepNumber,
  Stepper,
  StepSeparator,
  StepStatus,
  StepTitle,
  Text,
  Tooltip,
} from "@chakra-ui/react";
import { FC, useState } from "react";
import { useParams } from "react-router-dom";
import { useApi } from "../api/client";
import { LaunchpadDetail as Launchpad } from "../api/types";
import { CopyAddressButton } from "../utils/iconButtons";
import LaunchpadTimer from "../components/LaunchpadTimer";
import SocialLinks from "../components/SocialLinks";
import StatusMessage from "../components/StatusMessage";
import TokenImage from "../components/TokenImage";
import { formatAmount } from "../utils/formatAmount";
import { formatDateInKorean } from "../utils/formatDateInKorean";
import useToastNotification from "../hooks/useToastNotification";
import useDemoNotice from "../hooks/useDemoNotice";
import { useLaunchpadTimer } from "../hooks/useLaunchpadTimer";
import { QuestionOutlineIcon } from "@chakra-ui/icons";

const LaunchpadDetail: FC = () => {
  const { tokenAddress = "" } = useParams();
  const { data, error, retry } = useApi<Launchpad>(
    `/api/launchpads/${encodeURIComponent(tokenAddress)}`
  );

  if (!data) {
    return (
      <Flex w="100%" h="85vh">
        <StatusMessage
          error={error}
          onRetry={retry}
          listLink={{ to: "/launchpad", label: "런치패드 목록으로" }}
        />
      </Flex>
    );
  }

  return <LaunchpadContent launchpad={data} />;
};

const LaunchpadContent: FC<{ launchpad: Launchpad }> = ({ launchpad }) => {
  const { schedule } = launchpad;
  const { showToast } = useToastNotification();
  const showDemoNotice = useDemoNotice();
  const { phase, step } = useLaunchpadTimer(schedule);
  const [ticketAmount, setTicketAmount] = useState<number>(0);

  const onClickBuyTicket = () => {
    if (!(ticketAmount >= 0)) {
      showToast("잘못된 입력입니다.", "", "error");
      return;
    }

    showDemoNotice();
  };

  const onClickMax = () => {
    setTicketAmount(30); // 미정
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
        w="60%"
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
          w="100%"
          flexDir="column"
          justifyContent="center"
          alignItems="center"
        >
          <Stepper size="lg" colorScheme="teal" index={step} w="full" p={4}>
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
                <StepSeparator />
              </Step>
            ))}
          </Stepper>
          <Divider mb={4} borderColor="gray.600" />
        </Flex>
        <Flex
          flexDir="column"
          h="100%"
          alignItems="center"
          justifyContent="center"
          gap={4}
          p={8}
          className="styled-scrollbar"
        >
          <Flex flexDir="column" gap={4} mt={32}>
            <TokenImage
              src={launchpad.imageUrl}
              alt={launchpad.name}
              w="600px"
              h="auto"
              objectFit="contain"
              rounded="lg"
              mt={20}
            />
          </Flex>
          <Flex
            flexDir="column"
            justifyContent="space-between"
            w="full"
            gap={8}
          >
            <Flex justifyContent="space-between" mt={4}>
              <Text fontWeight="bold" fontSize="24px">
                {launchpad.name}
              </Text>
              <Flex gap={2}>
                <SocialLinks links={launchpad.socialLinks} size="sm" />
              </Flex>
            </Flex>
            <Text w="full" fontWeight="bold" fontSize="20px">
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
              <Flex alignItems="center" justifyContent="space-between">
                <Text fontWeight="bold" fontSize="24px">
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
              <Flex alignItems="center" justifyContent="space-between">
                <Text fontWeight="bold" fontSize="24px">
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
          <Grid
            w="full"
            templateColumns="repeat(2, 1fr)"
            gap={4}
            justifyContent="center"
            alignItems="center"
            h="40vh"
            mt={4}
          >
            <GridItem
              h="full"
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
              h="full"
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
              <Text fontWeight="bold" fontSize="24px" textAlign="center" p={4}>
                {formatAmount(launchpad.totalSupply, launchpad.decimals)}
              </Text>
            </GridItem>
          </Grid>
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
          </Flex>
          <Divider borderColor="gray.600" />
          <Flex
            flexDir="column"
            h="100%"
            gap={4}
            justifyContent="center"
            alignItems="center"
          >
            <LaunchpadTimer schedule={schedule} />
            {phase === "subscription" && (
                <Flex flexDir="column" gap={1}>
                  <Text color="#ffd700" fontWeight="bold" fontSize="20px">
                    -1,000 포인트
                  </Text>
                  <Button
                    bgColor="teal"
                    _hover={{ bgColor: "teal.400" }}
                    onClick={showDemoNotice}
                  >
                    <Text color="white" fontWeight="bold" fontSize="24px" p={2}>
                      구독
                    </Text>
                  </Button>
                </Flex>
              )}
            {phase === "ticket" && (
                <Flex
                  flexDir="column"
                  justifyContent="center"
                  alignItems="center"
                  gap={4}
                >
                      <Text
                        fontWeight="bold"
                        fontSize="20px"
                      >0장 보유</Text>
                      <InputGroup w="90%" mx={12}>
                        <Input
                          placeholder="티켓 수"
                          variant="filled"
                          bgColor="gray.700"
                          _hover={{ bgColor: "gray.600" }}
                          _placeholder={{ color: "gray.400" }}
                          _focus={{ bgColor: "gray.600", borderColor: "teal" }}
                          color="white"
                          value={ticketAmount}
                          onChange={(e) =>
                            setTicketAmount(Number(e.target.value))
                          }
                        />
                        <Button
                          bgColor="teal"
                          _hover={{ bgColor: "teal.400" }}
                          onClick={onClickMax}
                        >
                          <Text color="white" fontWeight="bold">
                            MAX
                          </Text>
                        </Button>
                        <Button
                          bgColor="teal"
                          _hover={{ bgColor: "teal.400" }}
                          mb={8}
                          ml={4}
                          w={20}
                          onClick={onClickBuyTicket}
                        >
                          <Text color="white" fontWeight="bold">
                            구매
                          </Text>
                        </Button>
                      </InputGroup>
                </Flex>
              )}
          </Flex>
        </Flex>
        <Grid
          templateColumns="repeat(2, 1fr)"
          gap={8}
          justifyContent="center"
          alignItems="center"
          h="40vh"
        >
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Text fontWeight="bold" fontSize="18px" p={2}>
                토큰 당 가격
              </Text>
              <Text fontWeight="bold" fontSize="18px" p={2} color="gray.500">
                ETH
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {formatAmount(launchpad.tokenPriceWei)}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between">
              <Text fontWeight="bold" fontSize="18px" p={2}>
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
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {formatAmount(launchpad.tokenPool, launchpad.decimals)}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Text fontWeight="bold" fontSize="18px" p={2}>
                티켓 당 가격
              </Text>
              <Text fontWeight="bold" fontSize="18px" p={2} color="gray.500">
                ETH
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {formatAmount(launchpad.ticketPriceWei)}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text fontWeight="bold" fontSize="18px" p={2}>
              당첨 티켓
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {launchpad.winningTickets.toLocaleString()}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Text fontWeight="bold" fontSize="18px" p={2}>
                목표 모금액
              </Text>
              <Text fontWeight="bold" fontSize="18px" p={2} color="gray.500">
                ETH
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {formatAmount(launchpad.targetAmountWei)}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text fontWeight="bold" fontSize="18px" p={2}>
              참여자
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {launchpad.subscriberCount.toLocaleString()}
            </Text>
          </GridItem>
        </Grid>
      </Flex>
    </Flex>
  );
};

export default LaunchpadDetail;
