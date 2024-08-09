import {
  Button,
  Text,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
} from "@chakra-ui/react";
import { ChevronDownIcon } from "@chakra-ui/icons";
import { FC } from "react";

interface HeaderNavProps {
  text: string;
  menuItem: string[] | undefined;
}

const HeaderNav: FC<HeaderNavProps> = ({ text, menuItem }) => {
  return (
    <Menu>
      <MenuButton
        as={Button}
        rightIcon={<ChevronDownIcon />}
        bgColor="white"
        className="styled-button"
      >
        <Text className="styled-text">{text}</Text>
      </MenuButton>
      <MenuList minWidth="150px">
        {menuItem?.map((v, i) => (
          <MenuItem key={i} bgColor="white" className="styled-button">
            <Text className="styled-text">{v}</Text>
          </MenuItem>
        ))}
      </MenuList>
    </Menu>
  );
};

export default HeaderNav;
