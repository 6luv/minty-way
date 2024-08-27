import { SearchIcon } from "@chakra-ui/icons";
import {
  IconButton,
  Input,
  InputGroup,
  InputRightElement,
} from "@chakra-ui/react";
import { Dispatch, FC, SetStateAction, useEffect, useState } from "react";


interface SearchProps {
  width: string;
  placeholder: string;
  tokens: IMyToken[];
  setFilteredData : Dispatch<SetStateAction<IMyToken[]|null>>;
}

const SearchNav: FC<SearchProps> = ({ width, placeholder, tokens, setFilteredData }) => {

  const searchCoin = (text : string) => {
    if(text == "") {
      setFilteredData(null);
      return;
    }
    const newFilteredData = tokens.filter((v) => v.name.toLowerCase().includes(text.toLowerCase()));
    setFilteredData(newFilteredData.length > 0 ? newFilteredData : null);
  }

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
        onChange={(e)=>{
          searchCoin(e.target.value);
          console.log(e.target.value)
        }}
        
      />
      <InputRightElement>
        <IconButton
          aria-label="Search"
          icon={<SearchIcon />}
          variant="ghost"
          colorScheme="teal"
          // onClick={searchCoin}
        />
      </InputRightElement>
    </InputGroup>
  );
};

export default SearchNav;
