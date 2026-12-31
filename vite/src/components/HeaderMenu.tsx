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
  /** 샘플 지갑일 때만 있다. */
  onReset?: () => void;
  onLogout: () => void;
}

const HeaderMenu: FC<HeaderMenuProps> = ({ text, onReset, onLogout }) => {
  const navigator = useNavigate();
  const onClickLogout = () => {
    onLogout();
    navigator("/");
  };

  const items = [
    { label: "마이페이지", onClick: () => navigator("/my-page") },
    ...(onReset ? [{ label: "처음으로 되돌리기", onClick: onReset }] : []),
    { label: "로그아웃", onClick: onClickLogout },
  ];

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
        {items.map(({ label, onClick }) => (
          <MenuItem key={label} onClick={onClick} bgColor="gray.700">
            <Text className="styled-text" color="white" fontWeight="bold">
              {label}
            </Text>
          </MenuItem>
        ))}
      </MenuList>
    </Menu>
  );
};

export default HeaderMenu;
