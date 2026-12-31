import { Box, Flex, useDisclosure } from "@chakra-ui/react";
import { FC, useEffect, useState } from "react";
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
import { useWorkspaceState, WorkspaceContext } from "../hooks/useWorkspace";

export interface OutletContext {
  wallet: Wallet | null;
  setWallet: (wallet: Wallet | null) => void;
  openWalletModal: () => void;
}

const Layout: FC = () => {
  const [wallet, setWalletState] = useState<Wallet | null>(() =>
    loadWalletKind() === "sample" ? sampleWallet : null
  );
  const workspace = useWorkspaceState(wallet?.kind === "sample");
  const {
    isOpen: isWalletModalOpen,
    onOpen: openWalletModal,
    onClose: closeWalletModal,
  } = useDisclosure();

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
    <WorkspaceContext.Provider value={workspace}>
      <Flex minH="100vh" flexDir="column" bgColor="backgroundColor">
        <Header
          wallet={wallet}
          setWallet={setWallet}
          openWalletModal={openWalletModal}
        />
        <Flex flexDir={{ base: "column", lg: "row" }} flex={1}>
          <Sidebar />
          <Box flex={1} minW={0}>
            <Outlet
              context={
                {
                  wallet,
                  setWallet,
                  openWalletModal,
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
    </WorkspaceContext.Provider>
  );
};

export default Layout;
