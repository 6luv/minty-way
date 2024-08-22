import { Button, Flex, Input } from "@chakra-ui/react";
import { FC } from "react";

const MultiInputSet : FC = () => {
    return (
        <Flex color="white" justifyContent="space-between">
            <Input w="75%"/>
            <Input w="15%"/>
            <Button>+</Button>
        </Flex>
    )
}

export default MultiInputSet;