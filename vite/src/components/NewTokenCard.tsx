import { Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC, useEffect } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useNavigate, useOutletContext } from "react-router-dom";
import { OutletContext } from "./Layout";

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

const NewTokenCard: FC = () => {
  const navigate = useNavigate();
  const { newTokenList, setNewTokenList } = useOutletContext<OutletContext>();

  const onClickToken = (token: IMyToken) => {
    navigate(`/token/${token.token_address}`, { state: token });
  };

  useEffect(() => {
    const fetchNewTokenList = async () => {
      try {
        const storedNewTokenList = JSON.parse(
          localStorage.getItem("newTokens") || "[]"
        );

        setNewTokenList(storedNewTokenList);
      } catch (error) {
        console.error(error);
      }
    };

    fetchNewTokenList();
  }, []);

  useEffect(() => {
    console.log(newTokenList);
  }, [newTokenList]);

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
                src={v.logo}
                alt="coin"
                w="40px"
                h="40px"
                borderRadius="full"
              />

              <Text fontSize="md" mt={2} color="white" fontWeight="bold">
                {v.name.length > 14 ? `${v.name.slice(0, 14)}...` : v.name}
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
