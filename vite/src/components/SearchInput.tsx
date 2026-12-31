import { SearchIcon } from "@chakra-ui/icons";
import {
  IconButton,
  Input,
  InputGroup,
  InputGroupProps,
  InputRightElement,
} from "@chakra-ui/react";
import { FC, useState } from "react";

interface SearchInputProps {
  width: InputGroupProps["width"];
  placeholder: string;
  onSearch: (text: string) => void;
}

const SearchInput: FC<SearchInputProps> = ({
  width,
  placeholder,
  onSearch,
}) => {
  const [text, setText] = useState<string>("");

  return (
    <InputGroup w={width}>
      <Input
        placeholder={placeholder}
        variant="filled"
        bgColor="gray.700"
        _hover={{ bgColor: "gray.600" }}
        _placeholder={{ color: "gray.400" }}
        _focus={{ bgColor: "gray.600", borderColor: "teal" }}
        color="white"
        maxLength={100}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) onSearch(text);
        }}
      />
      <InputRightElement>
        <IconButton
          aria-label="Search"
          icon={<SearchIcon />}
          variant="ghost"
          colorScheme="teal"
          onClick={() => onSearch(text)}
        />
      </InputRightElement>
    </InputGroup>
  );
};

export default SearchInput;
