import {
  Box,
  Button,
  Divider,
  Flex,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import PageBox from "../components/PageBox";
import { FC, useState } from "react";
import CreateTokenModal from "../components/CreateTokenModal";
import templateData from "../data/templateData.json";
import useToastNotification from "../hooks/useToastNotification";

const CreateToken: FC = () => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedTemplateIndex, setSelectedTemplateIndex] = useState<number>(0);
  const { showToast } = useToastNotification();

  const handleCreateToken = () => {
    if (selectedTemplateIndex !== null) {
      onOpen();
    } else {
      showToast("템플릿이 선택되지 않았습니다.", "", "error");
    }
  };

  const handleBoxClick = (index: number) => {
    setSelectedTemplateIndex(index);
  };

  return (
    <>
      <PageBox>
        <Flex justifyContent="space-between" alignItems="center" mb={6}>
          <Text fontSize="2xl" fontWeight="bold">
            토큰 생성
          </Text>
          <Button
            bgColor="teal"
            w={{ base: "100px", md: "170px" }}
            _hover={{ bgColor: "teal.400" }}
            onClick={handleCreateToken}
          >
            <Text
              color="white"
              fontWeight="bold"
              fontSize={{ base: "16px", "2xl": "20px" }}
            >
              생성
            </Text>
          </Button>
        </Flex>
        <Divider mb={4} borderColor="gray.600" />
        <Flex display={{ base: "none", md: "flex" }} px={4} mb={4}>
          <Box w={{ base: "150px", xl: "200px" }}>
            <Text fontSize="lg" fontWeight="bold" color="gray.400">
              토큰 이름
            </Text>
          </Box>
          <Box>
            <Text fontSize="lg" fontWeight="bold" color="gray.400">
              토큰 설명
            </Text>
          </Box>
        </Flex>
        <Divider mb={8} borderColor="white" />
        <Flex flexDir="column" gap={{ base: 4, "2xl": 8 }}>
          {templateData.map((v, i) => (
            <Box
              key={i}
              w="full"
              minH={{ base: "160px", "2xl": "200px" }}
              display="flex"
              p="4"
              borderRadius="md"
              boxShadow="lg"
              border={`1px solid ${
                selectedTemplateIndex === i ? "teal" : "white"
              }`}
              bgColor={selectedTemplateIndex === i ? "teal.800" : "boxColor"}
              cursor="pointer"
              onClick={() => handleBoxClick(i)}
              transition="background-color 0.3s ease"
            >
              <Flex
                w="full"
                flexDir={{ base: "column", md: "row" }}
                gap={{ base: 3, md: 0 }}
              >
                <Flex
                  w={{ base: "full", md: "150px", xl: "200px" }}
                  flexShrink={0}
                  justifyContent="center"
                  alignItems="center"
                  flexDir="column"
                >
                  <Text fontSize="24px" fontWeight="bold">
                    {v.template}
                  </Text>
                  <Text
                    fontSize={{ base: "16px", "2xl": "20px" }}
                    fontWeight="bold"
                  >
                    {v.price}
                  </Text>
                </Flex>
                <Flex flexDir="column" flex={1} minW={0}>
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    columnGap={4}
                  >
                    {v.properties.map((v, i) => (
                      <Text
                        key={i}
                        fontWeight="bold"
                        fontSize={{ base: "16px", "2xl": "20px" }}
                        borderBottom="2px"
                        borderColor="teal"
                        _focus={{ borderColor: "white" }}
                        p={2}
                      >
                        {v.key}
                      </Text>
                    ))}
                  </Flex>
                  <Flex
                    flex={1}
                    border="2px"
                    borderColor="teal"
                    mt={4}
                    p={2}
                    rounded="md"
                    justifyContent="center"
                    alignItems="center"
                  >
                    <Text
                      fontWeight="bold"
                      fontSize={{ base: "16px", "2xl": "20px" }}
                    >
                      {v.description}
                    </Text>
                  </Flex>
                </Flex>
              </Flex>
            </Box>
          ))}
        </Flex>
      </PageBox>
      <CreateTokenModal
        isOpen={isOpen}
        onClose={onClose}
        templateIndex={selectedTemplateIndex}
      />
    </>
  );
};

export default CreateToken;
