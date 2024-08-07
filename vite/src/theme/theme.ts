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
<<<<<<< HEAD
  styles: {
    global: {
      "*": {
        fontStyle: "italic",
      },
    },
  },
=======
>>>>>>> fadef743ad17abe574a3c554954843be32e8e07d
});

export default theme;
