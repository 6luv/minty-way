import { Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useNavigate } from "react-router-dom";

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
  newTokenList: IToken[];
}

const NewTokenCard: FC<NewTokenCardProps> = ({ newTokenList }) => {
  const navigate = useNavigate();

  const onClickToken = (token: IToken) => {
    navigate(`/token/${token.tokenInfo.token_address}`, { state: token });
  };

  return (
    <Flex w="70%" flexDir="column" justifyContent="center">
      <Slider {...sliderSettings}>
        {newTokenList.map((v, i) => (
          <Button
            key={i}
            display="flex"
            flexDir="column"
            p={4}
            borderWidth="2px"
            borderColor="white"
            bgColor="gray.700"
            _hover={{ borderColor: "teal" }}
            h="115px"
            maxW="155px"
            onClick={() => onClickToken(v)}
          >
            <Flex flexDir="column" alignItems="center">
              <Image
                src={v.tokenInfo?.logo ? v.tokenInfo.logo : "/coin.png"}
                alt="coin"
                w="40px"
                h="40px"
                borderRadius="full"
              />

              <Text fontSize="md" mt={2} color="white" fontWeight="bold">
                {/* {v.tokenInfo.name.length > 14
                  ? `${v.tokenInfo.name.slice(0, 14)}...`
                  : v.tokenInfo.name} */}
                {v.tokenInfo?.name ? v.tokenInfo.name : ""}
              </Text>
              <Text fontSize="sm" color="white" fontWeight="bold">
                {v.tokenInfo.symbol}
              </Text>
            </Flex>
          </Button>
        ))}
      </Slider>
    </Flex>
  );
};

export default NewTokenCard;
