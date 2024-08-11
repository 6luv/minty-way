import { extendTheme, ThemeConfig } from "@chakra-ui/react";

const colors = {
  brand: {
    50: "#e3f5ff", // 매우 연한 색상
    100: "#b8e0ff", // 연한 색상
    200: "#8bcaff", // 조금 더 진한 연한 색상
    300: "#5eb4ff", // 보통 밝기
    400: "#2f9eff", // 보통보다 진한 색상
    500: "#139CFF", // 기본 색상
    600: "#0e7ccc", // 조금 더 어두운 색상
    700: "#0a5d99", // 어두운 색상
    800: "#063f66", // 더 어두운 색상
    900: "#031f33", // 매우 어두운 색상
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
