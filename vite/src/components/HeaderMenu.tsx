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
import { useNavigate } from "react-router-dom";

interface HeaderMenuProps {
  text: string;
  menuItem: string[] | undefined;
  onLogout: () => void;
}

const HeaderMenu: FC<HeaderMenuProps> = ({ text, menuItem, onLogout }) => {
  const navigator = useNavigate();
  const onClickLogout = () => {
    onLogout();
    navigator("/");
  };

  return (
    <Menu>
      <MenuButton
        as={Button}
        rightIcon={<ChevronDownIcon />}
        bgColor="teal"
        variant="filled"
        w={{ base: "130px", md: "140px", xl: "170px" }}
        px={2}
        fontSize={{ base: "14px", md: "16px" }}
        iconSpacing={1}
        _hover={{ bgColor: "teal.400" }}
      >
        <Text className="styled-text" color="white" fontWeight="bold">
          {text}
        </Text>
      </MenuButton>
      <MenuList minWidth="150px" bgColor="gray.700">
        {menuItem?.map((v, i) => (
          <MenuItem
            key={i}
            onClick={
              v === "로그아웃" ? onClickLogout : () => navigator("/my-page")
            }
            bgColor="gray.700"
          >
            <Text className="styled-text" color="white" fontWeight="bold">
              {v}
            </Text>
          </MenuItem>
        ))}
      </MenuList>
    </Menu>
  );
};

export default HeaderMenu;
