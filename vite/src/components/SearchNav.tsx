import { SearchIcon } from "@chakra-ui/icons";
import {
  Box,
  Flex,
  Input,
  InputGroup,
  InputRightElement,
  Text,
} from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApi, withQuery } from "../api/client";
import { List, TokenSummary } from "../api/types";
import TokenImage from "./TokenImage";

const TYPING_PAUSE_MS = 300;

/** 모든 화면의 상단에서 쓰는 토큰 검색. 입력이 멈춘 뒤에 요청한다. */
const SearchNav: FC = () => {
  const navigate = useNavigate();
  const [text, setText] = useState<string>("");
  const [query, setQuery] = useState<string>("");
  const { data, error } = useApi<List<TokenSummary>>(
    query ? withQuery("/api/tokens", query) : null
  );

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const close = () => {
    setText("");
    setQuery("");
  };

  const message =
    error?.message ??
    (data?.items.length === 0 ? "검색 결과가 없습니다." : undefined);

  return (
    <Box position="relative">
      <InputGroup w="400px">
        <Input
          placeholder="토큰 이름, 심볼, 주소 검색"
          aria-label="토큰 검색"
          variant="filled"
          bgColor="gray.700"
          _hover={{ bgColor: "gray.600" }}
          _placeholder={{ color: "gray.400" }}
          _focus={{ bgColor: "gray.600", borderColor: "teal" }}
          color="white"
          maxLength={100}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && close()}
        />
        <InputRightElement>
          <SearchIcon color="teal" />
        </InputRightElement>
      </InputGroup>
      {query && (data || error) && (
        <Flex position="absolute" top="48px" left={0} flexDir="column" gap={1}>
          {message && (
            <Text
              role="status"
              w="640px"
              p={4}
              rounded="md"
              border="2px solid teal"
              bgColor="gray.900"
              color="white"
            >
              {message}
            </Text>
          )}
          {data?.items.map((token) => (
            <Flex
              key={token.address}
              as="button"
              textAlign="left"
              alignItems="center"
              rounded="md"
              border="2px solid teal"
              _hover={{ bg: "hoverColor" }}
              w="640px"
              h="70px"
              bgColor="gray.900"
              onClick={() => {
                navigate(`/token/${token.address}`);
                close();
              }}
            >
              <TokenImage
                src={token.imageUrl}
                alt=""
                w="26px"
                h="26px"
                m={4}
                borderRadius="full"
              />
              <Box color="white" fontSize="20px">
                <Text>
                  {token.name} ({token.symbol})
                </Text>
                <Text>{token.address}</Text>
              </Box>
            </Flex>
          ))}
        </Flex>
      )}
    </Box>
  );
};

export default SearchNav;
