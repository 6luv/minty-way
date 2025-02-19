import { SearchIcon } from "@chakra-ui/icons";
import {
  IconButton,
  Input,
  InputGroup,
  InputRightElement,
} from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import dummyData from "../data/dummyData.json";

interface SearchProps {
  width: string;
  placeholder: string;
  filteredData: TokenData[];
  setFilteredData: React.Dispatch<React.SetStateAction<TokenData[]>>;
}

const Search: FC<SearchProps> = ({
  width,
  placeholder,
  filteredData,
  setFilteredData,
}) => {
  const [searchName, setSearchName] = useState<string>("");
  const searchCoin = () => {
    const newFilteredData = dummyData.filter((v) =>
      v.tokenName.toLowerCase().includes(searchName.toLowerCase())
    );
    setFilteredData(newFilteredData);
  };

  useEffect(() => {
    console.log(filteredData);
  }, [filteredData]);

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
        onChange={(e) => setSearchName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            searchCoin();
          }
        }}
      />
      <InputRightElement>
        <IconButton
          aria-label="Search"
          icon={<SearchIcon />}
          variant="ghost"
          colorScheme="teal"
          onClick={searchCoin}
        />
      </InputRightElement>
    </InputGroup>
  );
};

export default Search;
