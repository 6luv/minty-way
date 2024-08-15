import {
  Box,
  Button,
  Divider,
  Flex,
  Image,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverHeader,
  PopoverTrigger,
  Text,
} from "@chakra-ui/react";
import { FC, useState } from "react";

const templates = [
  {
    image: "/coin.png",
    template: "밈 토큰",
    properties: [{ key: "supply 제한", description: "supply 설명" }],
  },
  {
    image: "/coin.png",
    template: "기본 토큰",
    properties: [
      { key: "supply 제한 없음", description: "supply 설명" },
      { key: "ownership", description: "ownership 설명" },
      { key: "mintable", description: "mintable 설명" },
      { key: "burnable", description: "burnable 설명" },
    ],
  },
  {
    image: "/coin.png",
    template: "토큰",
    properties: [
      { key: "supply 제한 없음", description: "supply 설명" },
      { key: "ownership", description: "ownership 설명" },
      { key: "mintable", description: "mintable 설명" },
      { key: "burnable", description: "burnable 설명" },
      { key: "추가 기능", description: "추가 기능 설명" },
    ],
  },
];

const CreateToken: FC = () => {
  const [selectedTemplateIndex, setSelectedTemplateIndex] = useState<
    number | null
  >(null);

  const handleCreateClick = () => {
    if (selectedTemplateIndex !== null) {
      alert(`선택된 템플릿: ${templates[selectedTemplateIndex].template}`);
    } else {
      alert("템플릿이 선택되지 않았습니다.");
    }
  };

  return (
    <Flex
      w="100%"
      h="85vh"
      p={4}
      my={8}
      mt={12}
      maxH="100vh"
      flexDir="column"
      justifyContent="flex-start"
      alignItems="center"
      bgColor="backgroundColor"
      color="white"
    >
      <Box
        w="80%"
        h="85vh"
        p={6}
        borderRadius="lg"
        bgColor="boxColor"
        boxShadow="lg"
        border="3px solid"
        borderColor="teal"
      >
        <Flex justifyContent="space-between" alignItems="center" mb={6}>
          <Text fontSize="2xl" fontWeight="bold">
            토큰 생성
          </Text>
          <Button
            bgColor="teal"
            w="170px"
            _hover={{ bgColor: "teal.400" }}
            onClick={handleCreateClick}
          >
            <Text color="white" fontWeight="bold" fontSize="20px">
              생성
            </Text>
          </Button>
        </Flex>
        <Divider mb={4} borderColor="gray.600" />
        <Flex justifyContent="center" gap={6} p={4} w="100%" wrap="wrap">
          {templates.map((v, i) => (
            <Popover
              key={i}
              isOpen={selectedTemplateIndex === i}
              onOpen={() => setSelectedTemplateIndex(i)}
              onClose={() => setSelectedTemplateIndex(null)}
              placement="bottom"
            >
              <PopoverTrigger>
                <Button
                  w="300px"
                  h="350px"
                  bgColor="boxColor"
                  border="2px solid"
                  borderColor={selectedTemplateIndex === i ? "teal" : "white"}
                  borderRadius="md"
                  p={0}
                  display="flex"
                  flexDir="column"
                  alignItems="center"
                  overflow="hidden"
                  _hover={{ bgColor: "hoverColor" }}
                  _focus={{
                    boxShadow: `0 0 0 3px teal`,
                    borderColor: "teal",
                  }}
                  onClick={() => setSelectedTemplateIndex(i)}
                >
                  <Image
                    src={v.image}
                    alt={`coin-${i}`}
                    boxSize="150px"
                    objectFit="cover"
                    borderBottom="2px solid"
                    borderColor="white"
                    bgColor="white"
                    w="full"
                  />
                  <Text color="white" fontWeight="bold" fontSize="24px" my={2}>
                    {v.template}
                  </Text>
                  <Box
                    p={2}
                    w="full"
                    flex="1"
                    display="flex"
                    flexDir="column"
                    justifyContent="center"
                    alignItems="center"
                  >
                    {v.properties.map((property, idx) => (
                      <Flex
                        key={idx}
                        flexDir="column"
                        mb={1}
                        alignItems="center"
                      >
                        <Text color="white" fontWeight="bold" fontSize="18px">
                          {property.key}
                        </Text>
                      </Flex>
                    ))}
                  </Box>
                </Button>
              </PopoverTrigger>
              <PopoverContent
                bgColor="boxColor"
                border="2px solid"
                borderColor="teal"
                w="300px"
              >
                <PopoverArrow />
                <PopoverHeader fontSize="18px">{v.template}</PopoverHeader>
                <PopoverBody>
                  {v.properties.map((property, idx) => (
                    <Flex key={idx} flexDir="column" mb={2}>
                      <Text fontWeight="bold" fontSize="18px">
                        {property.key} : {property.description}
                      </Text>
                    </Flex>
                  ))}
                </PopoverBody>
              </PopoverContent>
            </Popover>
          ))}
        </Flex>
      </Box>
    </Flex>
  );
};

export default CreateToken;
