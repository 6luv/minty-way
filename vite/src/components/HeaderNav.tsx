import {
  Button,
  Text,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
} from "@chakra-ui/react";
import { FC } from "react";
import { ChevronDownIcon } from "@chakra-ui/icons";

interface HeaderNavProps {
  text: string;
  menu?: boolean;
}

const HeaderNav: FC<HeaderNavProps> = ({ text, menu }) => {
  return (
    <>
      {menu ? (
        <Menu>
          <MenuButton
            as={Button}
            rightIcon={<ChevronDownIcon />}
            variant="ghost"
            _hover={{
              bgColor: "white",
              color: "black",
            }}
          >
            <Text
              position="relative"
              display="inline-block"
              color="black"
              _hover={{
                _after: {
                  content: '""',
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: "-2px",
                  height: "2px",
                  backgroundColor: "brand.500",
                },
              }}
              _after={{
                content: '""',
                position: "absolute",
                left: 0,
                right: 0,
                bottom: "-2px",
                height: "2px",
              }}
            >
              {text}
            </Text>
          </MenuButton>
          <MenuList>
            <MenuItem>Mint / Burn</MenuItem>
            <MenuItem>권한 관리</MenuItem>
          </MenuList>
        </Menu>
      ) : (
        <Button
          mr={4}
          variant="ghost"
          _hover={{
            bgColor: "white",
            color: "black",
          }}
        >
          <Text
            position="relative"
            display="inline-block"
            color="black"
            _hover={{
              _after: {
                content: '""',
                position: "absolute",
                left: 0,
                right: 0,
                bottom: "-2px",
                height: "2px",
                backgroundColor: "brand.500",
              },
            }}
            _after={{
              content: '""',
              position: "absolute",
              left: 0,
              right: 0,
              bottom: "-2px",
              height: "2px",
            }}
          >
            {text}
          </Text>
        </Button>
      )}
    </>
  );
};

export default HeaderNav;
