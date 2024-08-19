import {
  Box,
  Button,
  Divider,
  Flex,
  Grid,
  GridItem,
  Image,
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
  useSteps,
} from "@chakra-ui/react";
import { FC } from "react";
import { useLocation, useOutletContext } from "react-router-dom";
import {
  ExternalDiscordButton,
  ExternalGithubButton,
  ExternalTelegramButton,
  ExternalWebsiterButton,
  ExternalWhitepaperButton,
  ExternalXButton,
} from "../utils/iconButtons";
import PresaleStatus from "../components/PresaleStatus";
import { OutletContext } from "../components/Layout";
import { formatDateInKorean } from "../utils/formatDateInKorean";

const PresaleDetail: FC = () => {
  const location = useLocation();
  const presale = location.state;
  const { step } = useOutletContext<OutletContext>();

  const steps = [
    {
      title: "구독",
      StartTime: formatDateInKorean(presale.subscriptionStartTime),
      EndTime: formatDateInKorean(presale.subscriptionEndTime),
    },
    {
      title: "스냅샷",
      StartTime: formatDateInKorean(presale.snapshotStartTime),
      EndTime: formatDateInKorean(presale.snapshotEndTime),
    },
    {
      title: "티켓 구매",
      StartTime: formatDateInKorean(presale.ticketStartTime),
      EndTime: formatDateInKorean(presale.ticketEndTime),
    },
    {
      title: "추첨",
      StartTime: formatDateInKorean(presale.lotteryStartTime),
      EndTime: formatDateInKorean(presale.lotteryEndTime),
    },
    {
      title: "토큰 분배",
      StartTime: formatDateInKorean(presale.redemptionTime),
    },
  ];

  const { activeStep } = useSteps({
    index: step,
    count: steps.length,
  });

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
          <Stepper
            size="lg"
            colorScheme="teal"
            index={activeStep}
            w="full"
            p={4}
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
          <Flex flexDir="column" gap={4}>
            <Image
              src={presale.image}
              alt={presale.name}
              w="500px"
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
                {presale.name}
              </Text>
              <Flex gap={2}>
                <ExternalGithubButton href="https://github.com" size="sm" />
                <ExternalXButton href="https://x.com/" size="sm" />
                <ExternalTelegramButton
                  href="https://web.telegram.org/"
                  size="sm"
                />
                <ExternalDiscordButton href="https://discord.com/" size="sm" />
                <ExternalWhitepaperButton href="https://google.com" size="sm" />
                <ExternalWebsiterButton href="https://google.com/" size="sm" />
              </Flex>
            </Flex>
            <Text w="full" fontWeight="bold" fontSize="20px">
              {presale.description}
            </Text>
          </Flex>
          <Divider my={4} borderColor="gray.600" />
          <Grid
            w="full"
            templateColumns="repeat(3, 1fr)"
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
                {presale.projectInfo.network}
              </Text>
            </GridItem>
            <GridItem
              h="full"
              border="3px solid"
              borderColor="gray.600"
              borderRadius="lg"
            >
              <Text fontWeight="bold" fontSize="18px" p={2}>
                총 발행량
              </Text>
              <Divider borderColor="gray.600" />
              <Text fontWeight="bold" fontSize="24px" textAlign="center" p={4}>
                {Number(presale.projectInfo.totalSupply).toLocaleString()}
              </Text>
            </GridItem>
            <GridItem
              h="full"
              border="3px solid"
              borderColor="gray.600"
              borderRadius="lg"
            >
              <Text fontWeight="bold" fontSize="18px" p={2}>
                하드 캡
              </Text>
              <Divider borderColor="gray.600" />
              <Text fontWeight="bold" fontSize="24px" textAlign="center" p={4}>
                ${Number(presale.projectInfo.hardCap).toLocaleString()}
              </Text>
            </GridItem>
            <GridItem
              h="full"
              border="3px solid"
              borderColor="gray.600"
              borderRadius="lg"
            >
              <Text fontWeight="bold" fontSize="18px" p={2}>
                플랫폼 모집 금액
              </Text>
              <Divider borderColor="gray.600" />
              <Text fontWeight="bold" fontSize="24px" textAlign="center" p={4}>
                ${Number(presale.projectInfo.platformRaise).toLocaleString()}
              </Text>
            </GridItem>
            <GridItem
              h="full"
              border="3px solid"
              borderColor="gray.600"
              borderRadius="lg"
            >
              <Text fontWeight="bold" fontSize="18px" p={2}>
                프로젝트 평가액
              </Text>
              <Divider borderColor="gray.600" />
              <Text fontWeight="bold" fontSize="24px" textAlign="center" p={4}>
                ${Number(presale.projectInfo.projectValuation).toLocaleString()}
              </Text>
            </GridItem>
            <GridItem
              h="full"
              border="3px solid"
              borderColor="gray.600"
              borderRadius="lg"
            >
              <Text fontWeight="bold" fontSize="18px" p={2}>
                초기 시가총액
              </Text>
              <Divider borderColor="gray.600" />
              <Text fontWeight="bold" fontSize="24px" textAlign="center" p={4}>
                ${Number(presale.projectInfo.initialMarketCap).toLocaleString()}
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
              프리세일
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
            <PresaleStatus presale={presale} />
            <InputGroup w={60}>
              <Input
                placeholder="티켓 수"
                variant="filled"
                bgColor="gray.700"
                _hover={{ bgColor: "gray.600" }}
                _placeholder={{ color: "gray.400" }}
                _focus={{ bgColor: "gray.600", borderColor: "teal" }}
                color="white"
              />
              <Button colorScheme="teal" mb={8}>
                구매
              </Button>
            </InputGroup>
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
                출시 가격
              </Text>
              <Text fontWeight="bold" fontSize="18px" color="gray.500" p={2}>
                USDC
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {Number(presale.ticketInfo.launchPrice).toLocaleString()}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text fontWeight="bold" fontSize="18px" p={2}>
              총 모금액
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {Number(presale.ticketInfo.totalAmount).toLocaleString()}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text fontWeight="bold" fontSize="18px" p={2}>
              총 발행량
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {Number(presale.ticketInfo.totalIssued).toLocaleString()}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text fontWeight="bold" fontSize="18px" p={2}>
              총 당첨 티켓 수
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {Number(presale.ticketInfo.totalWinningTickets).toLocaleString()}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Flex justifyContent="space-between" alignItems="center">
              <Text fontWeight="bold" fontSize="16px" p={2}>
                티켓 당 교환 금액
              </Text>
              <Text fontWeight="bold" fontSize="18px" color="gray.500" p={2}>
                USDC
              </Text>
            </Flex>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {Number(presale.ticketInfo.redemptionAmount).toLocaleString()}{" "}
            </Text>
          </GridItem>
          <GridItem
            h="full"
            border="3px solid"
            borderColor="teal"
            borderRadius="lg"
          >
            <Text fontWeight="bold" fontSize="18px" p={2}>
              총 참가자 수
            </Text>
            <Divider mb={4} borderColor="gray.600" />
            <Text fontWeight="bold" fontSize="24px" textAlign="center">
              {presale.ticketInfo.totalParticipants}
            </Text>
          </GridItem>
        </Grid>
      </Flex>
    </Flex>
  );
};

export default PresaleDetail;
