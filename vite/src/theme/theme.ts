import { extendTheme, ThemeConfig } from "@chakra-ui/react";

const colors = {
  brand: {
    500: "#139CFF",
  },
};

const config: ThemeConfig = {
  initialColorMode: "light",
  useSystemColorMode: false,
};

const theme = extendTheme({
  config,
  colors,
  fonts: {
    heading: "PFStardust, sans-serif",
    body: "PFStardust, sans-serif",
  },
  styles: {
    global: {
      "*": {
        // fontStyle: "italic",
      },
    },
  },
});

export default theme;
