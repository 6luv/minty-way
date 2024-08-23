import { Button, Flex, Input } from "@chakra-ui/react";
import { FC, useState } from "react";

interface MultiInputSetProps {
    inputNumber : number;
    setInputNumber : React.Dispatch<React.SetStateAction<number>>;
    index : number;
    checkFormat : () => void;       
    setInputValue : React.Dispatch<React.SetStateAction<string>>
    setIsWriting : React.Dispatch<React.SetStateAction<boolean>>;

}

const MultiInputSet : FC<MultiInputSetProps> = ({inputNumber, setInputNumber, index, setInputValue, setIsWriting}) => {

    const [walletAddr, setWalletAddr] = useState<string>("");
    const [amount, setAmount] = useState<string>("");

    const addInputSet = () => {
        setInputValue((prev) => prev + `${walletAddr}, ${amount}\n`); // set함수 안에 () => 값 하면 이전값에 새로운값 추가할 수 있음 return prev + 값
        setInputNumber(inputNumber + 1);
        setIsWriting(false);
    };
    
    const subInputSet = () => {
        setInputNumber(inputNumber - 1);
    };

    const inputChangeWallet = (e: any) => {
        setWalletAddr(e.target.value);
        setIsWriting(true);
    };
    
    const inputChangeAmount = (e: any) => {
        setAmount(e.target.value);
        setIsWriting(true);
    };

    return (
        <Flex color="white" justifyContent="space-between" mt={2}>
            <Input w="75%" placeholder="지갑주소" onChange={inputChangeWallet}/>
            <Input w="15%" placeholder="수량" onChange={inputChangeAmount}/>
            {inputNumber === index + 1 ? 
                <Button w={4} onClick={() => {
                    // checkFormat()
                    addInputSet();
                }}>+</Button>
                :
                <Button w={4} onClick={subInputSet}>-</Button>
            }
            {index}
        </Flex>
    )
}

export default MultiInputSet;