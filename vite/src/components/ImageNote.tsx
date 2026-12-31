import { Text } from "@chakra-ui/react";
import { FC } from "react";

const ImageNote: FC = () => (
  <Text mt={2} fontSize="14px" color="gray.400">
    선택 사항입니다. 올린 이미지는 저장하지 않고 기본 이미지를 사용합니다.
  </Text>
);

export default ImageNote;
