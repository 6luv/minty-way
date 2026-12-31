import { Button, Flex, Text } from "@chakra-ui/react";
import { FC } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useNavigate } from "react-router-dom";
import { TokenSummary } from "../api/types";
import TokenImage from "./TokenImage";

const sliderSettings = {
  dots: false,
  infinite: true,
  slidesToShow: 7,
  slidesToScroll: 3,
  autoplay: true,
  autoplaySpeed: 2000,
  pauseOnHover: true,
  centerPadding: "0px",
};

interface NewTokenCardProps {
  newTokenList: TokenSummary[];
}

const NewTokenCard: FC<NewTokenCardProps> = ({ newTokenList }) => {
  const navigate = useNavigate();

  return (
    <Flex w="70%" flexDir="column" justifyContent="center">
      <Slider {...sliderSettings}>
        {newTokenList.map((v) => (
          <Button
            key={v.address}
            display="flex"
            flexDir="column"
            p={4}
            borderWidth="2px"
            borderColor="white"
            bgColor="gray.700"
            _hover={{ borderColor: "teal" }}
            h="115px"
            maxW="155px"
            onClick={() => navigate(`/token/${v.address}`)}
          >
            <Flex flexDir="column" alignItems="center">
              <TokenImage
                src={v.imageUrl}
                alt="coin"
                w="40px"
                h="40px"
                borderRadius="full"
              />

              <Text fontSize="md" mt={2} color="white" fontWeight="bold">
                {v.name}
              </Text>
              <Text fontSize="sm" color="white" fontWeight="bold">
                {v.symbol}
              </Text>
            </Flex>
          </Button>
        ))}
      </Slider>
    </Flex>
  );
};

export default NewTokenCard;
