import { Flex } from "@chakra-ui/react";
import { FC } from "react";
import Header from "./Header";
import { Outlet } from "react-router-dom";

const Layout: FC = () => {
  return (
    // <Flex bgColor="red.100" maxH={1280} mx="auto" minH="100vh" flexDir="column">
    <Flex
      bgColor="gray.700"
      maxH={1280}
      mx="auto"
      minH="100vh"
      flexDir="column"
    >
      <Header />
      {/* <Flex bgColor="blue.100" flexGrow={1}> */}
      <Flex bgColor="" flexGrow={1}>
        <Outlet />
      </Flex>
    </Flex>
  );
};

export default Layout;
