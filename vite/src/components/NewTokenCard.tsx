import { Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

const sliderSettings = {
  dots: true,
  infinite: true,
  slidesToShow: 7,
  slidesToScroll: 3,
  autoplay: true,
  autoplaySpeed: 2000,
  pauseOnHover: true,
  centerMode: true,
  centerPadding: "0px",
};

const NewTokenCard: FC = () => {
  const [newToken, setNewToken] = useState<INewToken[]>([]);

  const tempNewToken = () => {
    setNewToken([
      ...newToken,
      { image: "../public/coin.jpg", name: "Name1", symbol: "Symbol1" },
      { image: "../public/coin.jpg", name: "Name2", symbol: "Symbol2" },
      { image: "../public/coin.jpg", name: "Name3", symbol: "Symbol3" },
      { image: "../public/coin.jpg", name: "Name4", symbol: "Symbol4" },
      { image: "../public/coin.jpg", name: "Name5", symbol: "Symbol5" },
      { image: "../public/coin.jpg", name: "Name6", symbol: "Symbol6" },
      { image: "../public/coin.jpg", name: "Name7", symbol: "Symbol7" },
      { image: "../public/coin.jpg", name: "Name8", symbol: "Symbol8" },
      { image: "../public/coin.jpg", name: "Name9", symbol: "Symbol9" },
      { image: "../public/coin.jpg", name: "Name10", symbol: "Symbol10" },
    ]);
  };

  useEffect(() => tempNewToken(), []);

  return (
    <Flex w="70%" flexDir="column" justifyContent="center">
      <Slider {...sliderSettings}>
        {newToken.map((v, i) => (
          <Button
            key={i}
            display="flex"
            flexDir="column"
            alignItems="center"
            justifyContent="center"
            p={4}
            borderWidth="1px"
            borderColor="brand.500"
            bgColor="white"
            _hover={{ borderColor: "brand.500" }}
            height="auto"
            maxW="fit-content"
            w="full"
          >
            <Image src={v.image} alt="coin" w="40px" h="40px" />
            <Text fontSize="sm" mt={2}>
              {v.name}
            </Text>
            <Text fontSize="sm">{v.symbol}</Text>
          </Button>
        ))}
      </Slider>
    </Flex>
  );
};

export default NewTokenCard;
