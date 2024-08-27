import { SearchIcon } from "@chakra-ui/icons";
import {
  IconButton,
  Input,
  InputGroup,
  InputRightElement,
} from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";

interface SearchProps {
  width: string;
  placeholder: string;
  filteredData : IToken[];
  setFilteredData: React.Dispatch<React.SetStateAction<IToken[]>>;
  tokens : IToken[];
}

const SearchMy: FC<SearchProps> = ({ width, placeholder, filteredData, setFilteredData, tokens }) => {
  
  const [searchName, setSearchName] = useState<string>("");
  const searchCoin = () => {
    const newFilteredData = tokens.filter((v) => v.tokenInfo.name.toLowerCase().includes(searchName.toLowerCase()));
    setFilteredData(newFilteredData);
  }

  useEffect(() => {console.log(filteredData)}, [filteredData])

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
        onChange={(e)=>setSearchName(e.target.value)}
        onKeyDown={(e) => {
          if(e.key === 'Enter') {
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

export default SearchMy;
