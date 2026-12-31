import { Box, Button, Divider, Flex, Select, Text } from "@chakra-ui/react";
import { ChangeEvent, FC, useState } from "react";
import * as XLSX from "xlsx";
import MultiInputSet from "../components/MultiInputSet";
import MultiTextarea from "../components/MultiTextarea";
import MultiUploadTooltip from "../components/MultiUploadTooltip";
import { TbSend } from "react-icons/tb";
import useToastNotification from "../hooks/useToastNotification";
import { sendToWorkspace } from "../api/client";
import { useWalletTokens } from "../hooks/useApi";
import { useWorkspace } from "../hooks/useWorkspace";
import { useWorkspaceAction } from "../hooks/useWorkspaceAction";
import { SAMPLE_WALLET_ADDRESS } from "../lib/wallet";
import { formatAmount } from "../utils/formatAmount";
import { parseRecipients } from "../utils/parseRecipients";

/** 엑셀의 숫자 칸은 1e+21처럼 바뀔 수 있어, 지수 없이 적는다. */
const toPlainText = (value: unknown) =>
  typeof value === "number"
    ? value.toLocaleString("en-US", {
        useGrouping: false,
        maximumFractionDigits: 20,
      })
    : String(value).trim();

const Multi: FC = () => {
  const [inputValue, setInputValue] = useState<string>("");
  /** 파일에서 읽은 내용은 "수정"을 누르기 전까지 잠근다. */
  const [isFromFile, setIsFromFile] = useState<boolean>(false);
  const [inputKey, setInputKey] = useState<number>(0); // 키값을 관리할 상태 : 동일한 excel파일 선택했을때 브라우저가 변경으로 인식하지 않아서 onChange이벤트 발생 X
  //react key속성을 사용해서 <input type="file">로 input요소를 강제로 다시 렌더링 하면 동일 파일 선택했을 때도 onChange이벤트 발생
  const [addrAmountInputPage, setAddrAmountInputPage] = useState<number>(0);
  const [isWriting, setIsWriting] = useState<boolean>(true);
  const [tokenAddress, setTokenAddress] = useState<string>("");
  const { showToast } = useToastNotification();
  const { isSample } = useWorkspace();
  const { run, isPending } = useWorkspaceAction();
  const { data, error, retry } = useWalletTokens();
  const tokens = data?.items ?? [];
  const token = tokens.find(({ address }) => address === tokenAddress);

  const selectPlaceholder = !isSample
    ? "샘플 지갑을 연결하면 토큰을 고를 수 있습니다."
    : error
    ? error.message
    : !data
    ? "토큰을 불러오는 중입니다."
    : tokens.length === 0
    ? "보유한 토큰이 없습니다."
    : "보낼 토큰을 골라 주세요.";

  const openInputPage = (page: number) => {
    setAddrAmountInputPage(page);
    setInputValue("");
    setIsFromFile(false);
    setIsWriting(true);
    setInputKey((key) => key + 1); // 직접 입력한 줄도 비운다.
  };

  const onClickSend = () => {
    if (isSample && !token) {
      showToast("보낼 토큰을 골라 주세요.", "", "error");
      return;
    }

    let recipients: ReturnType<typeof parseRecipients>;
    try {
      recipients = parseRecipients(inputValue, {
        address: isSample ? SAMPLE_WALLET_ADDRESS : undefined,
        token,
      });
    } catch (problem) {
      setIsFromFile(false);
      showToast((problem as Error).message, "", "error", 5000);
      return;
    }

    run(
      () =>
        sendToWorkspace("POST", `/tokens/${tokenAddress}/transfers`, {
          recipients,
        }),
      () => openInputPage(addrAmountInputPage)
    );
  };

  const onChangeFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const reader = new FileReader(); // 브라우저 내에서 파일을 읽을 수 있도록 해주는 객체 웹API 일부
    //fileReader는 readAsArrayBuffer, readAsText, readAsDataURL 메서드에 따라 result형식 달라짐
    try {
      if (!e.currentTarget.files) return;
      const file = e.currentTarget.files[0];
      if (!file) return;
      const fileType = file.type;
      const validExcelTypes = [
        "application/vnd.ms-excel", // .xls
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
        "text/csv", // csv
        "text/plain", //txt
      ];

      if (!validExcelTypes.includes(fileType)) {
        alert("엑셀 파일이 아닙니다");
        return;
      }
      reader.readAsArrayBuffer(file); //fileReader의 onload 이벤트 트리거
    } catch (error) {
      console.error(error);
    }

    //onload는 파일 읽기가 완료되었을 때 호출할 코드 정의
    reader.onload = (event) => {
      //event.target이 null이 아닌지, event.target.result가 undefined가 아닌지

      if (event.target?.result) {
        const arrayBuffer = event.target.result;
        const workbook = XLSX.read(arrayBuffer, {
          type: "array",
          raw: true, // csv와 txt의 수량을 숫자로 바꾸지 않는다.
        });
        const sheetNames = workbook.SheetNames; //시트 전체 이름 호출
        const sheetName = sheetNames[0]; //첫번째 시트 이름
        const sheet = workbook.Sheets[sheetName]; //시트들 중에 첫번째 시트 선택

        //참조할 값이 있는지 확인, 참조할 값 없다면 빈 엑셀임
        if (sheet["!ref"]) {
          const sheetRange = XLSX.utils.decode_range(sheet["!ref"]);
          //sheetRange.start.row
          let excelData = "";
          for (let row = sheetRange.s.r; row <= sheetRange.e.r; row++) {
            const cellA = sheet[XLSX.utils.encode_cell({ r: row, c: 0 })];
            const cellB = sheet[XLSX.utils.encode_cell({ r: row, c: 1 })];

            if (cellA && cellB) {
              const concatAddressAmount = `${toPlainText(
                cellA.v
              )},${toPlainText(cellB.v)}`;
              excelData += concatAddressAmount + "\n"; // 주소, 수량 엔터 역할 줄바꿈
            } else {
              alert(
                `엑셀의 ${row + 1}행에 있는 지갑 주소 ${
                  cellA?.v ?? ""
                } 혹은 보내는 수량을 확인해 주세요.`
              );
            }
          }
          setInputValue(excelData.trim());
          setIsFromFile(true);
        } else {
          alert("빈엑셀 입니다"); //출력확인
        }
        setInputKey((key) => key + 1);
      }
    };
  };

  return (
    <Flex
      flexDir="column"
      w="100%"
      px={{ base: 3, lg: 6 }}
      py={{ base: 4, lg: 8 }}
      alignItems="center"
      bgColor="gray.800"
    >
      <Flex
        flexDir="column"
        borderWidth="3px"
        borderColor="teal"
        w="full"
        maxW="4xl"
        minH="xs"
        mx="auto"
        p="5"
        borderRadius="lg"
        boxShadow="lg"
        bgColor="boxColor"
      >
        <Text fontSize="2xl" fontWeight="bold" pb="6" color="white">
          토큰 다중 전송
        </Text>
        <Divider mb={4} borderColor="gray.600" />
        <Flex>
          <Flex flexDir="column" width="100%">
            <Box fontWeight="bold" fontSize="xl" color="white">
              토큰 선택
            </Box>
            <Select
              mt="4"
              variant="ghost"
              borderColor="brand.500"
              borderWidth="2px"
              cursor="pointer"
              color="white"
              bgColor="gray.600"
              aria-label="토큰 선택"
              placeholder={selectPlaceholder}
              isDisabled={tokens.length === 0}
              value={token?.address ?? ""}
              onChange={(e) => setTokenAddress(e.target.value)}
              sx={{ option: { bgColor: "gray.700" } }}
            >
              {tokens.map(({ address, name, symbol, balance, decimals }) => (
                <option key={address} value={address}>
                  {name} · {formatAmount(balance, decimals)} {symbol}
                </option>
              ))}
            </Select>
            {error && (
              <Button mt="2" size="sm" alignSelf="start" onClick={retry}>
                다시 시도
              </Button>
            )}
          </Flex>
        </Flex>
        <Flex flexDir="column" pt="4">
          <Flex alignItems="center" justifyContent="space-between">
            <Text mb="4" fontWeight="bold" fontSize="xl" color="white">
              주소 수량 입력
            </Text>
          </Flex>
          <Flex justifyContent="space-between" mb="4">
            <Button
              w="49%"
              onClick={() => openInputPage(0)}
            >
              주소 수량 입력 1
            </Button>
            <Button
              w="49%"
              onClick={() => openInputPage(1)}
            >
              주소 수량 입력 2
            </Button>
          </Flex>
          {addrAmountInputPage == 0 ? (
            <MultiTextarea
              value={inputValue}
              isDisabled={isFromFile}
              onChange={setInputValue}
            />
          ) : (
            <MultiInputSet
              key={inputKey}
              setInputValue={setInputValue}
              setIsWriting={setIsWriting}
            />
          )}
          {addrAmountInputPage == 0 ? (
            <>
              <MultiUploadTooltip
                inputKey={inputKey}
                onChangeFile={onChangeFile}
                isFromFile={isFromFile}
                onEdit={() => setIsFromFile(false)}
              />
              <Button
                isLoading={isPending}
                onClick={onClickSend}
                borderColor="teal.500"
                borderWidth="2px"
                mt="5"
                bgColor="teal"
                _hover={{ bgColor: "teal.400" }}
                color="white"
              >
                <TbSend size="20" />
                <Text ml="1" _hover="teal.400">
                  전송하기
                </Text>
              </Button>
            </>
          ) : (
            <>
              {isWriting ? (
                <></>
              ) : (
                <Button
                  isLoading={isPending}
                onClick={onClickSend}
                  borderColor="teal.500"
                  borderWidth="2px"
                  mt="5"
                  bgColor="teal"
                  _hover={{ bgColor: "teal.400" }}
                  color="white"
                >
                  <TbSend size="20" />
                  <Text ml="1" _hover="teal.400">
                    전송하기
                  </Text>
                </Button>
              )}
            </>
          )}
          <Text mt="4" color="white">
            계정당 전송 수수료 : 0.0001 ETH
          </Text>
        </Flex>
      </Flex>
    </Flex>
  );
};

export default Multi;
