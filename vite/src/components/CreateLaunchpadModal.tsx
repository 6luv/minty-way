import {
  Button,
  Divider,
  Flex,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Text,
  Textarea,
  Tooltip,
} from "@chakra-ui/react";
import { FC, useState } from "react";
import "react-datepicker/dist/react-datepicker.css";
import DatePickerInput from "./DatePickerInput";
import useToastNotification from "../hooks/useToastNotification";
import { useWorkspaceAction } from "../hooks/useWorkspaceAction";
import { sendToWorkspace } from "../api/client";
import { TokenSummary } from "../api/types";
import { formatAmount } from "../utils/formatAmount";
import { parseAmount } from "../utils/parseAmount";
import ImageNote from "./ImageNote";
import { QuestionOutlineIcon } from "@chakra-ui/icons";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_WINNING_TICKETS = 2147483647;

const scheduleFields = [
  { key: "subscriptionStartAt", label: "구독 시작 시간" },
  { key: "subscriptionEndAt", label: "구독 종료 시간" },
  { key: "ticketStartAt", label: "티켓 구매 시작 시간" },
  { key: "ticketEndAt", label: "티켓 구매 종료 시간" },
  { key: "lotteryStartAt", label: "추첨 시작 시간" },
  { key: "lotteryEndAt", label: "추첨 종료 시간" },
  { key: "redemptionAt", label: "토큰 분배 시간" },
];

/** 종료 시각(홀수 번째)은 시작보다 늦어야 하고, 다음 단계는 바로 시작할 수 있다. */
const isInOrder = (times: number[], index: number) =>
  index % 2 === 1
    ? times[index - 1] < times[index]
    : times[index - 1] <= times[index];

interface CreateLaunchpadModalProps {
  onClose: () => void;
  token: TokenSummary;
  /** 샘플 지갑의 잔액(최소 단위) */
  balance: string;
}

const CreateLaunchpadModal: FC<CreateLaunchpadModalProps> = ({
  onClose,
  token,
  balance,
}) => {
  const { showToast } = useToastNotification();
  const { run, isPending } = useWorkspaceAction();

  const [times, setTimes] = useState<number[]>(() => {
    const now = Date.now();
    return scheduleFields.map((_, index) => now + index * DAY_MS);
  });
  const [openPicker, setOpenPicker] = useState<number | null>(null);

  const [description, setDescription] = useState<string>("");
  const [tokenPool, setTokenPool] = useState<string>("");
  const [winningTickets, setWinningTickets] = useState<string>("");
  const [targetAmount, setTargetAmount] = useState<string>("");
  const [selectedFileName, setSelectedFileName] = useState<string>("");

  const pool = parseAmount(tokenPool, token.decimals);
  const target = parseAmount(targetAmount);
  const tickets = /^\d+$/.test(winningTickets.trim())
    ? BigInt(winningTickets.trim())
    : 0n;

  const handleTimeChange = (index: number, time: number) => {
    setOpenPicker(null);
    setTimes((prev) => {
      const next = prev.map((value, i) => (i === index ? time : value));
      if (index === next.length - 1 || isInOrder(next, index + 1)) return next;

      // 뒤의 일정보다 늦어지면, 간격을 유지한 채 뒤의 일정도 함께 미룬다.
      const delay = time - prev[index];
      return next.map((value, i) => (i > index ? value + delay : value));
    });
  };

  const renderDatePickers = (start: number, end: number) =>
    scheduleFields.slice(start, end).map(({ key, label }, offset) => {
      const index = start + offset;
      const min = new Date(index === 0 ? Date.now() : times[index - 1]);
      return (
        <DatePickerInput
          key={key}
          label={label}
          selectedDate={times[index]}
          onChange={(time) => handleTimeChange(index, time)}
          pickerOpen={openPicker === index}
          onClickPicker={() => setOpenPicker(index)}
          onClosePicker={() => setOpenPicker(null)}
          minDate={min}
          minTime={min}
        />
      );
    });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFileName(event.target.files?.[0]?.name ?? "");
  };

  const findProblem = () => {
    if (!description.trim()) return "프로젝트 설명을 입력해 주세요.";
    if (description.trim().length > 1000) {
      return "프로젝트 설명은 1000자 이하로 입력해 주세요.";
    }
    if (times.some((_, index) => index > 0 && !isInOrder(times, index))) {
      return "일정의 순서를 확인해 주세요.";
    }
    if (!pool) return "토큰 풀은 0보다 큰 숫자로 입력해 주세요.";
    if (tickets < 1n || tickets > BigInt(MAX_WINNING_TICKETS)) {
      return `당첨 티켓은 1부터 ${MAX_WINNING_TICKETS.toLocaleString()}까지의 정수로 입력해 주세요.`;
    }
    if (!target) return "목표 모금액은 0보다 큰 숫자로 입력해 주세요.";
    if (pool % tickets !== 0n) {
      return "토큰 풀은 당첨 티켓 수로 나누어떨어져야 합니다.";
    }
    if (target % tickets !== 0n) {
      return "목표 모금액은 당첨 티켓 수로 나누어떨어져야 합니다.";
    }
    if (pool > BigInt(balance)) {
      return `토큰 풀이 잔액 ${formatAmount(balance, token.decimals)}개보다 많습니다.`;
    }
  };

  const onClickCreateLaunchpad = () => {
    const problem = findProblem();
    if (problem) {
      showToast(problem, "", "error");
      return;
    }

    run(
      () =>
        sendToWorkspace("POST", "/launchpads", {
          tokenAddress: token.address,
          description: description.trim(),
          tokenPool: pool?.toString(),
          targetAmountWei: target?.toString(),
          winningTickets: Number(tickets),
          schedule: Object.fromEntries(
            scheduleFields.map(({ key }, index) => [
              key,
              new Date(times[index]).toISOString(),
            ])
          ),
        }),
      onClose
    );
  };

  return (
    <Modal isOpen onClose={onClose} size="6xl" isCentered>
      <ModalOverlay />
      <ModalContent
        mx={3}
        bgColor="boxColor"
        border="3px solid"
        borderColor="teal"
        borderRadius="xl"
      >
        <ModalBody>
          <Flex flexDir="column">
            <ModalHeader fontSize="32px" color="white" textAlign="center">
              런치패드 생성
            </ModalHeader>
            <ModalCloseButton mt={4} mr={2} color="teal" fontSize="28px" />
          </Flex>
          <Divider mb={4} borderColor="gray.600" />
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  토큰 이름
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="토큰 이름"
                value={token.name}
                isDisabled={true}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  토큰 심볼
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="토큰 심볼"
                value={token.symbol}
                isDisabled={true}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  토큰 이미지
                </Text>
              </Flex>
              <Button
                as="label"
                htmlFor="file-upload"
                bgColor="backgroundColor"
                color="white"
                p={4}
                borderRadius="md"
                textAlign="center"
                h="50px"
                border="2px solid"
                borderColor="gray.300"
                _hover={{ bgColor: "gray.600" }}
              >
                <Text fontSize="20px" fontWeight="bold">
                  {selectedFileName || "파일 선택"}
                </Text>
                <Input
                  id="file-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  display="none"
                />
              </Button>
              <ImageNote />
            </Flex>
          </Flex>
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            <Flex flexDir="column" color="white" p={4} w="full">
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  프로젝트 설명
                </Text>
              </Flex>
              <Textarea
                fontWeight="bold"
                fontSize="20px"
                placeholder="프로젝트에 대한 설명을 적어주세요."
                onChange={(e) => setDescription(e.target.value)}
                _focus={{
                  border: "2px solid",
                  borderColor: "teal",
                  outline: "none",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            {renderDatePickers(0, 2)}
          </Flex>
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            {renderDatePickers(2, 4)}
          </Flex>
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            {renderDatePickers(4, 7)}
          </Flex>
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  블록체인 네트워크
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="블록체인 네트워크"
                value="Arbitrum"
                isDisabled={true}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  총 발행량
                </Text>
              </Flex>
              <Input
                fontSize="20px"
                fontWeight="bold"
                placeholder="총 발행량"
                value={formatAmount(token.totalSupply, token.decimals)}
                isDisabled={true}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
                gap={2}
              >
                <Text fontWeight="bold" fontSize="20px">
                  토큰 당 가격
                </Text>
                <Tooltip
                  label="목표 모금액 / 토큰 풀"
                  fontSize="lg"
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
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="토큰 당 가격"
                value={
                  target && pool
                    ? formatAmount(
                        (
                          (target * 10n ** BigInt(token.decimals)) /
                          pool
                        ).toString()
                      )
                    : ""
                }
                isDisabled={true}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex h="40px" justifyContent="start" alignItems="center" gap={2}>
                <Text fontWeight="bold" fontSize="20px">
                  토큰 풀
                </Text>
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
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="토큰 풀"
                onChange={(e) => setTokenPool(e.target.value)}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
                gap={2}
              >
                <Text fontWeight="bold" fontSize="20px">
                  티켓 당 가격
                </Text>
                <Tooltip
                  label="목표 모금액 / 당첨 티켓 수"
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
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="티켓 당 가격"
                h="50px"
                isDisabled={true}
                value={
                  target && tickets
                    ? formatAmount((target / tickets).toString())
                    : ""
                }
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
                gap={2}
              >
                <Text fontWeight="bold" fontSize="20px">
                  당첨 티켓
                </Text>
                <Tooltip
                  label="당첨될 티켓의 수"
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
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="당첨 티켓"
                onChange={(e) => setWinningTickets(e.target.value)}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
          <Flex
            flexDir={{ base: "column", lg: "row" }}
            justifyContent="center"
            gap={2}
          >
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex h="40px" justifyContent="start" alignItems="center" gap={2}>
                <Text fontWeight="bold" fontSize="20px">
                  목표 모금액
                </Text>
                <Tooltip
                  label="모금할 금액"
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
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="목표 모금액"
                onChange={(e) => setTargetAmount(e.target.value)}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex
              flexDir="column"
              color="white"
              p={4}
              w={{ base: "full", lg: "41%" }}
            >
              <Flex
                w="full"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  참여자
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="참여자"
                isDisabled={true}
                value={0}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
        </ModalBody>
        <Flex my={4} justifyContent="center">
          <Button
            bgColor="teal"
            _hover={{ bgColor: "teal.400" }}
            w="93%"
            isLoading={isPending}
            onClick={onClickCreateLaunchpad}
          >
            <Text color="white" fontSize="20px" fontWeight="bold">
              런치패드 생성
            </Text>
          </Button>
        </Flex>
      </ModalContent>
    </Modal>
  );
};

export default CreateLaunchpadModal;
