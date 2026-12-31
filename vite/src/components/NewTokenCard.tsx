import { Box, Button, Flex, Text, useBreakpointValue } from "@chakra-ui/react";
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
  slidesToScroll: 1,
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
  const slidesToShow = useBreakpointValue(
    { base: 2, md: 4, xl: 5, "2xl": 7 },
    { ssr: false }
  );

  return (
    <Box w={{ base: "80%", xl: "75%", "2xl": "70%" }} minW={0}>
      <Slider {...sliderSettings} slidesToShow={slidesToShow}>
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
            w="full"
            maxW="155px"
            mx="auto"
            onClick={() => navigate(`/token/${v.address}`)}
          >
            <Flex flexDir="column" alignItems="center" w="full">
              <TokenImage
                src={v.imageUrl}
                alt="coin"
                w="40px"
                h="40px"
                borderRadius="full"
              />

              <Text
                w="full"
                fontSize="md"
                mt={2}
                color="white"
                fontWeight="bold"
                isTruncated
              >
                {v.name}
              </Text>
              <Text
                w="full"
                fontSize="sm"
                color="white"
                fontWeight="bold"
                isTruncated
              >
                {v.symbol}
              </Text>
            </Flex>
          </Button>
        ))}
      </Slider>
    </Box>
  );
};

export default NewTokenCard;
