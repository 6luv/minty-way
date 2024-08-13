import { Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

const sliderSettings = {
  dots: false,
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
      { image: "../public/coin.png", name: "Name1", symbol: "Symbol1" },
      { image: "../public/coin.png", name: "Name2", symbol: "Symbol2" },
      { image: "../public/coin.png", name: "Name3", symbol: "Symbol3" },
      { image: "../public/coin.png", name: "Name4", symbol: "Symbol4" },
      { image: "../public/coin.png", name: "Name5", symbol: "Symbol5" },
      { image: "../public/coin.png", name: "Name6", symbol: "Symbol6" },
      { image: "../public/coin.png", name: "Name7", symbol: "Symbol7" },
      { image: "../public/coin.png", name: "Name8", symbol: "Symbol8" },
      { image: "../public/coin.png", name: "Name9", symbol: "Symbol9" },
      { image: "../public/coin.png", name: "Name10", symbol: "Symbol10" },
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
            borderWidth="2px"
            borderColor="white"
            bgColor="gray.700"
            _hover={{ borderColor: "teal" }}
            height="auto"
            maxW="fit-content"
            w="full"
          >
            <Image src={v.image} alt="coin" w="40px" h="40px" />
            <Text fontSize="sm" mt={2} color="white">
              {v.name}
            </Text>
            <Text fontSize="sm" color="white">
              {v.symbol}
            </Text>
          </Button>
        ))}
      </Slider>
    </Flex>
  );
};

export default NewTokenCard;
