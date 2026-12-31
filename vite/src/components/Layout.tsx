import { Box, Flex, useDisclosure } from "@chakra-ui/react";
import { Dispatch, FC, SetStateAction, useEffect, useState } from "react";
import Header from "./Header";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import WalletConnectModal from "./WalletConnectModal";
import {
  getConnectedOwnAddress,
  loadWalletKind,
  sampleWallet,
  saveWalletKind,
  Wallet,
} from "../lib/wallet";

export interface OutletContext {
  wallet: Wallet | null;
  setWallet: (wallet: Wallet | null) => void;
  openWalletModal: () => void;
  launchpadList: ILaunchpad[];
  setLaunchpadList: Dispatch<SetStateAction<ILaunchpad[]>>;
  step: number;
  setStep: Dispatch<SetStateAction<number>>;
  newTokenList: IToken[];
  setNewTokenList: Dispatch<SetStateAction<IToken[]>>;
}

const Layout: FC = () => {
  const [wallet, setWalletState] = useState<Wallet | null>(() =>
    loadWalletKind() === "sample" ? sampleWallet : null
  );
  const {
    isOpen: isWalletModalOpen,
    onOpen: openWalletModal,
    onClose: closeWalletModal,
  } = useDisclosure();
  const [launchpadList, setLaunchpadList] = useState<ILaunchpad[]>([]);
  const [step, setStep] = useState<number>(0);
  const [newTokenList, setNewTokenList] = useState<IToken[]>([]);

  const setWallet = (nextWallet: Wallet | null) => {
    setWalletState(nextWallet);
    saveWalletKind(nextWallet?.kind ?? null);
  };

  useEffect(() => {
    if (loadWalletKind() !== "own") return;

    const restoreOwnWallet = async () => {
      const address = await getConnectedOwnAddress();
      // 확인하는 동안 방문자가 다른 지갑을 골랐다면 그 선택을 유지한다.
      if (loadWalletKind() !== "own") return;
      if (address) setWalletState({ kind: "own", address });
      else saveWalletKind(null);
    };

    restoreOwnWallet();
  }, []);

  return (
    <Flex minH="100vh" flexDir="column" bgColor="backgroundColor">
      <Sidebar />
      <Flex flexDir="column" flex={1} ml={{ base: 0, md: 240 }}>
        <Header
          wallet={wallet}
          setWallet={setWallet}
          openWalletModal={openWalletModal}
        />
        <Box flex={1} mt={16}>
          <Outlet
            context={
              {
                wallet,
                setWallet,
                openWalletModal,
                launchpadList,
                setLaunchpadList,
                step,
                setStep,
                newTokenList,
                setNewTokenList,
              } satisfies OutletContext
            }
          />
        </Box>
      </Flex>
      <WalletConnectModal
        isOpen={isWalletModalOpen}
        onClose={closeWalletModal}
        onConnect={setWallet}
      />
    </Flex>
  );
};

export default Layout;
