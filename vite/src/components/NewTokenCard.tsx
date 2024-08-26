import { Button, Flex, Image, Text } from "@chakra-ui/react";
import { FC, useEffect } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
// import dummyData from "../data/dummyData.json";
import { useNavigate, useOutletContext } from "react-router-dom";
import { OutletContext } from "./Layout";
// import { getBalance } from "../scripts/erc20Contract";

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

  const convertToMyToken = (token: IToken): IMyToken => {
    if (!token.token.image) {
      token.token.image = "/coin.png";
    }

    return {
      balance: token.balance,
      decimals: 18,
      logo: token.token.logo as string,
      name: token.token.name,
      percentage_relative_to_total_supply:
        (token.balance / token.token.totalSupply) * 100,
      possible_spam: false,
      symbol: token.token.symbol,
      thumbnail: token.token.image as string,
      token_address: token.tokenAddress,
      total_supply: token.token.totalSupply,
      total_supply_formatted: (
        token.token.totalSupply / Math.pow(10, 18)
      ).toFixed(2),
      verified_contract: false,
    };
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
