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
} from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import "react-datepicker/dist/react-datepicker.css";
import DatePickerInput from "./DatePickerInput";
import { OutletContext } from "./Layout";
import { useOutletContext } from "react-router-dom";
import useToastNotification from "../hooks/useToastNotification";
import { deployPresale } from "../scripts/deployPresaleContract";

interface CreatePresaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: IMyToken;
  onPresaleCreated: (presale: IPresale) => void;
}

const CreatePresaleModal: FC<CreatePresaleModalProps> = ({
  isOpen,
  onClose,
  token,
  onPresaleCreated,
}) => {
  const { presaleList } = useOutletContext<OutletContext>();
  const { showToast } = useToastNotification();
  const [loading, setLoading] = useState<boolean>(false);

  const [subscriptionStartTime, setSubscriptionStartTime] = useState<number>(
    Number(new Date())
  );
  const [subscriptionEndTime, setSubscriptionEndTime] = useState<number>(
    Number(new Date())
  );
  const [snapshotTime, setSnapshotTime] = useState<number>(Number(new Date()));
  const [ticketStartTime, setTicketStartTime] = useState<number>(
    Number(new Date())
  );
  const [ticketEndTime, setTicketEndTime] = useState<number>(
    Number(new Date())
  );
  const [lotteryStartTime, setLotteryStartTime] = useState<number>(
    Number(new Date())
  );
  const [lotteryEndTime, setLotteryEndTime] = useState<number>(
    Number(new Date())
  );
  const [redemptionTime, setRedemptionTime] = useState<number>(
    Number(new Date())
  );

  useEffect(() => console.log(subscriptionStartTime), [subscriptionStartTime]);

  const [subscriptionStartTimePickerOpen, setSubscriptionStartTimePickerOpen] =
    useState<boolean>(false);
  const [subscriptionEndTimePickerOpen, setSubscriptionEndTimePickerOpen] =
    useState<boolean>(false);
  const [snapshotTimePickerOpen, setSnapshotTimePickerOpen] =
    useState<boolean>(false);
  const [ticketStartTimePickerOpen, setTicketStartTimePickerOpen] =
    useState<boolean>(false);
  const [ticketEndTimePickerOpen, setTicketEndTimePickerOpen] =
    useState<boolean>(false);
  const [lotteryStartTimePickerOpen, setLotteryStartTimePickerOpen] =
    useState<boolean>(false);
  const [lotteryEndTimePickerOpen, setLotteryEndTimePickerOpen] =
    useState<boolean>(false);
  const [redemptionTimePickerOpen, setRedemptionTimePickerOpen] =
    useState<boolean>(false);

  const [description, setDescription] = useState<string>("");
  const [hardCap, setHardCap] = useState<number>(0);
  const [platformRaise, setPlatformRaise] = useState<number>(0);
  const [projectValuation, setProjectValuation] = useState<number>(0);
  const [initialMarketCap, setInitialMarketCap] = useState<number>(0);

  const [launchPrice, setLaunchPrice] = useState<number>(0);
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [totalIssued, setTotalIssued] = useState<number>(0);
  const [totalWinningTickets, setTotalWinningTickets] = useState<number>(0);
  const [redemptionAmount, setRedemptionAmount] = useState<number>(0);
  const [totalParticipants, setTotalParticipants] = useState<number>(0);

  const [selectedImage, setSelectedImage] = useState<
    string | ArrayBuffer | null | undefined
  >();
  const [selectedFileName, setSelectedFileName] = useState<string>("");

  const handleSubscriptionStartTimeClick = () => {
    setSubscriptionStartTimePickerOpen(true);
  };

  const handleSubscriptionStartTimeChange = (date: number) => {
    setSubscriptionStartTime(date);
    setSubscriptionEndTime(date);
    setSubscriptionStartTimePickerOpen(false);
  };

  const handleSubscriptionEndTimeClick = () => {
    setSubscriptionEndTimePickerOpen(true);
  };

  const handleSubscriptionEndTimeChange = (date: number) => {
    setSubscriptionEndTime(date);
    setSnapshotTime(date);
    setSubscriptionEndTimePickerOpen(false);
  };

  const handleSnapshotTimeClick = () => {
    setSnapshotTimePickerOpen(true);
  };

  const handleSnapshotTimeChange = (date: number) => {
    setSnapshotTime(date);
    setTicketStartTime(date);
    setSnapshotTimePickerOpen(false);
  };

  const handleTicketStartTimeClick = () => {
    setTicketStartTimePickerOpen(true);
  };

  const handleTicketStartTimeChange = (date: number) => {
    setTicketStartTime(date);
    setTicketEndTime(date);
    setTicketStartTimePickerOpen(false);
  };

  const handleTicketEndTimeClick = () => {
    setTicketEndTimePickerOpen(true);
  };

  const handleTicketEndTimeChange = (date: number) => {
    setTicketEndTime(date);
    setLotteryStartTime(date);
    setTicketEndTimePickerOpen(false);
  };

  const handleLotteryStartTimeClick = () => {
    setLotteryStartTimePickerOpen(true);
  };

  const handleLotteryStartTimeChange = (date: number) => {
    setLotteryStartTime(date);
    setLotteryEndTime(date);
    setLotteryStartTimePickerOpen(false);
  };

  const handleLotteryEndTimeClick = () => {
    setLotteryEndTimePickerOpen(true);
  };

  const handleLotteryEndTimeChange = (date: number) => {
    setLotteryEndTime(date);
    setRedemptionTime(date);
    setLotteryEndTimePickerOpen(false);
  };

  const handleRedemptionTimeClick = () => {
    setRedemptionTimePickerOpen(true);
  };

  const handleRedemptionTimeChange = (date: number) => {
    setRedemptionTime(date);
    setRedemptionTimePickerOpen(false);
  };

  const datePickers = [
    {
      label: "구독 시작 시간",
      selectedDate: subscriptionStartTime,
      onChange: handleSubscriptionStartTimeChange,
      pickerOpen: subscriptionStartTimePickerOpen,
      onClickPicker: handleSubscriptionStartTimeClick,
      onClosePicker: () => setSubscriptionStartTimePickerOpen(false),
      minDate: new Date(),
      minTime: new Date(),
    },
    {
      label: "구독 종료 시간",
      selectedDate: subscriptionEndTime,
      onChange: handleSubscriptionEndTimeChange,
      pickerOpen: subscriptionEndTimePickerOpen,
      onClickPicker: handleSubscriptionEndTimeClick,
      onClosePicker: () => setSubscriptionEndTimePickerOpen(false),
      minDate: new Date(subscriptionStartTime),
      minTime: new Date(subscriptionStartTime),
    },
    {
      label: "스냅샷 시간",
      selectedDate: snapshotTime,
      onChange: handleSnapshotTimeChange,
      pickerOpen: snapshotTimePickerOpen,
      onClickPicker: handleSnapshotTimeClick,
      onClosePicker: () => setSnapshotTimePickerOpen(false),
      minDate: new Date(subscriptionEndTime),
      minTime: new Date(subscriptionEndTime),
    },
    {
      label: "티켓 구매 시작 시간",
      selectedDate: ticketStartTime,
      onChange: handleTicketStartTimeChange,
      pickerOpen: ticketStartTimePickerOpen,
      onClickPicker: handleTicketStartTimeClick,
      onClosePicker: () => setTicketStartTimePickerOpen(false),
      minDate: new Date(snapshotTime),
      minTime: new Date(snapshotTime),
    },
    {
      label: "티켓 구매 종료 시간",
      selectedDate: ticketEndTime,
      onChange: handleTicketEndTimeChange,
      pickerOpen: ticketEndTimePickerOpen,
      onClickPicker: handleTicketEndTimeClick,
      onClosePicker: () => setTicketEndTimePickerOpen(false),
      minDate: new Date(ticketStartTime),
      minTime: new Date(ticketStartTime),
    },
    {
      label: "추첨 시작 시간",
      selectedDate: lotteryStartTime,
      onChange: handleLotteryStartTimeChange,
      pickerOpen: lotteryStartTimePickerOpen,
      onClickPicker: handleLotteryStartTimeClick,
      onClosePicker: () => setLotteryStartTimePickerOpen(false),
      minDate: new Date(ticketEndTime),
      minTime: new Date(ticketEndTime),
    },
    {
      label: "추첨 종료 시간",
      selectedDate: lotteryEndTime,
      onChange: handleLotteryEndTimeChange,
      pickerOpen: lotteryEndTimePickerOpen,
      onClickPicker: handleLotteryEndTimeClick,
      onClosePicker: () => setLotteryEndTimePickerOpen(false),
      minDate: new Date(lotteryStartTime),
      minTime: new Date(lotteryStartTime),
    },
    {
      label: "토큰 분배 시간",
      selectedDate: redemptionTime,
      onChange: handleRedemptionTimeChange,
      pickerOpen: redemptionTimePickerOpen,
      onClickPicker: handleRedemptionTimeClick,
      onClosePicker: () => setRedemptionTimePickerOpen(false),
      minDate: new Date(lotteryEndTime),
      minTime: new Date(lotteryEndTime),
    },
  ];

  const renderDatePickers = (pickers: IDatePicker[]) =>
    pickers.map((picker, index) => (
      <DatePickerInput
        key={index}
        label={picker.label}
        selectedDate={picker.selectedDate}
        onChange={picker.onChange}
        pickerOpen={picker.pickerOpen}
        onClickPicker={picker.onClickPicker}
        onClosePicker={picker.onClosePicker}
        minDate={picker.minDate}
        minTime={picker.minTime}
      />
    ));

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const imageUrl = reader.result;
        setSelectedImage(imageUrl);
        setSelectedFileName(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const onClickCreatePresale = async () => {
    if (
      !description ||
      !selectedImage ||
      hardCap <= 0 ||
      platformRaise <= 0 ||
      projectValuation <= 0 ||
      initialMarketCap <= 0 ||
      launchPrice <= 0 ||
      totalAmount <= 0 ||
      totalIssued <= 0 ||
      totalWinningTickets <= 0 ||
      redemptionAmount <= 0
    ) {
      showToast("모든 필드를 올바르게 입력해 주세요.", "", "error");
      return;
    }

    const newPresale: IPresale = {
      tokenAddress: token.token_address,
      name: token.name,
      description,
      image: selectedImage,
      subscriptionStartTime,
      subscriptionEndTime,
      snapshotTime,
      ticketStartTime,
      ticketEndTime,
      lotteryStartTime,
      lotteryEndTime,
      redemptionTime,
      projectInfo: {
        network: "Arbitrum",
        totalSupply: token.total_supply,
        hardCap,
        platformRaise,
        projectValuation,
        initialMarketCap,
      },
      ticketInfo: {
        launchPrice,
        totalAmount,
        totalIssued,
        totalWinningTickets,
        redemptionAmount,
        totalParticipants,
      },
    };

    // try {
    //   const presaleAddress = await deployPresale();
    //   console.log(`Presale Manager deployed at address: ${presaleAddress}`);
    // } catch (error) {
    //   console.error("Error deploying Presale Manager:", error);
    // }

    const storedPresaleList = JSON.parse(
      localStorage.getItem("presaleList") || "[]"
    );
    const updatedPresaleList = [...storedPresaleList, newPresale];
    localStorage.setItem("presaleList", JSON.stringify(updatedPresaleList));
    onPresaleCreated(newPresale);
    onClose();
  };

  useEffect(() => console.log(presaleList), [presaleList]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="6xl" isCentered>
      <ModalOverlay />
      <ModalContent
        bgColor="boxColor"
        border="3px solid"
        borderColor="teal"
        borderRadius="xl"
        className="styled-scrollbar"
        maxHeight="900px"
      >
        <ModalBody>
          <Flex flexDir="column">
            <ModalHeader fontSize="32px" color="white" textAlign="center">
              프리세일 생성
            </ModalHeader>
            <ModalCloseButton mt={4} mr={2} color="teal" fontSize="28px" />
          </Flex>
          <Divider mb={4} borderColor="gray.600" />
          <Flex justifyContent="center" gap={2}>
            <Flex flexDir="column" color="white" p={4} w="41%">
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
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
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
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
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
            </Flex>
          </Flex>
          <Flex justifyContent="center" gap={2}>
            <Flex flexDir="column" color="white" p={4} w="full">
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  프리세일 설명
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
          <Flex justifyContent="center" gap={2}>
            {renderDatePickers(datePickers.slice(0, 2))}
          </Flex>
          <Flex justifyContent="center" gap={2}>
            {renderDatePickers(datePickers.slice(2, 5))}
          </Flex>
          <Flex justifyContent="center" gap={2}>
            {renderDatePickers(datePickers.slice(5, 8))}
          </Flex>
          <Flex justifyContent="center" gap={2}>
            <Flex flexDir="column" color="white" p={4} w="41%">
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
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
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
                value={Number(token.total_supply).toLocaleString()}
                isDisabled={true}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  토큰 당 가격
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="토큰 당 가격"
                onChange={(e) => setHardCap(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
          <Flex justifyContent="center" gap={2}>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  토큰 풀
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="토큰 풀"
                onChange={(e) => setPlatformRaise(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  티켓 당 가격
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="티켓 당 가격"
                onChange={(e) => setProjectValuation(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  당첨 티켓
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="당첨 티켓"
                onChange={(e) => setInitialMarketCap(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
          <Flex justifyContent="center" gap={2}>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  총 모금액
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="총 모금액"
                onChange={(e) => setLaunchPrice(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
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
                onChange={(e) => setTotalAmount(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  발행량
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="발행량"
                onChange={(e) => setTotalIssued(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
          </Flex>
          <Flex justifyContent="center" gap={2}>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex h="40px" justifyContent="start" alignItems="center">
                <Text fontWeight="bold" fontSize="20px">
                  총 당첨 티켓 수
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="총 당첨 티켓 수"
                onChange={(e) => setTotalWinningTickets(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  티켓 당 교환 금액
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="티켓 당 교환 금액"
                onChange={(e) => setRedemptionAmount(Number(e.target.value))}
                h="50px"
                _focus={{
                  bgColor: "gray.700",
                  borderColor: "teal",
                  boxShadow: "none",
                }}
              />
            </Flex>
            <Flex flexDir="column" color="white" p={4} w="41%">
              <Flex
                w="45%"
                h="40px"
                justifyContent="start"
                alignItems="center"
                borderRadius="md"
              >
                <Text fontWeight="bold" fontSize="20px">
                  총 참가자 수
                </Text>
              </Flex>
              <Input
                fontSize="24px"
                fontWeight="bold"
                placeholder="총 참가자 수"
                value={totalParticipants}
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
        </ModalBody>
        <Flex my={4} justifyContent="center">
          <Button
            bgColor="teal"
            _hover={{ bgColor: "teal.400" }}
            w="93%"
            onClick={onClickCreatePresale}
          >
            <Text color="white" fontSize="20px" fontWeight="bold">
              프리세일 생성
            </Text>
          </Button>
        </Flex>
      </ModalContent>
    </Modal>
  );
};

export default CreatePresaleModal;
