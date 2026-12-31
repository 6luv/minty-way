import { Button, Flex, Spinner, Text } from "@chakra-ui/react";
import { FC } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api/client";

interface StatusMessageProps {
  error?: ApiError;
  onRetry?: () => void;
  /** 불러오기는 끝났지만 보여줄 것이 없을 때의 안내 */
  emptyText?: string;
  /** 찾을 수 없을 때 돌아갈 목록 */
  listLink?: { to: string; label: string };
}

const wrongAddressCodes = [
  "INVALID_ADDRESS",
  "TOKEN_NOT_FOUND",
  "LAUNCHPAD_NOT_FOUND",
];

/** 불러오는 중, 결과 없음, 오류를 같은 모양으로 안내한다. */
const StatusMessage: FC<StatusMessageProps> = ({
  error,
  onRetry,
  emptyText,
  listLink,
}) => {
  // 주소가 틀린 경우에는 다시 시도해도 결과가 같다.
  const canRetry = error && !wrongAddressCodes.includes(error.code);

  return (
    <Flex
      role={error ? "alert" : "status"}
      flexDir="column"
      justifyContent="center"
      alignItems="center"
      gap={6}
      w="full"
      minH="200px"
      h="full"
      color="white"
    >
      {!error && !emptyText && (
        <Spinner thickness="4px" color="teal" size="xl" label="불러오는 중" />
      )}
      {(error || emptyText) && (
        <Text
          fontWeight="bold"
          fontSize={{ base: "18px", lg: "24px" }}
          textAlign="center"
          px={4}
        >
          {error ? error.message : emptyText}
        </Text>
      )}
      {canRetry && (
        <Button
          bgColor="teal"
          color="white"
          _hover={{ bgColor: "teal.400" }}
          onClick={onRetry}
        >
          다시 시도
        </Button>
      )}
      {error && !canRetry && listLink && (
        <Button
          as={Link}
          to={listLink.to}
          bgColor="teal"
          color="white"
          _hover={{ bgColor: "teal.400" }}
        >
          {listLink.label}
        </Button>
      )}
    </Flex>
  );
};

export default StatusMessage;
