import { Button, Text } from "@chakra-ui/react";
import { FC } from "react";

interface HeaderNavProps {
  text: string;
}

const HeaderNav: FC<HeaderNavProps> = ({ text }) => {
  return (
    <Button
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
  );
};

export default HeaderNav;
