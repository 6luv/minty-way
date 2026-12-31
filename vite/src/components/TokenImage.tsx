import { Image, ImageProps } from "@chakra-ui/react";
import { FC } from "react";

const DEFAULT_IMAGE = "/coin.png";

interface TokenImageProps extends Omit<ImageProps, "src"> {
  src: string | null;
}

/** 이미지가 없거나 불러오지 못하면 기본 이미지를 보여준다. */
const TokenImage: FC<TokenImageProps> = ({ src, ...props }) => (
  <Image
    src={src ?? DEFAULT_IMAGE}
    fallbackSrc={DEFAULT_IMAGE}
    fallbackStrategy="onError"
    {...props}
  />
);

export default TokenImage;
