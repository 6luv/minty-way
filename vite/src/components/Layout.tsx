import { Box, Flex, useDisclosure } from "@chakra-ui/react";
import { FC, useCallback, useEffect, useMemo, useState } from "react";
import { Outlet } from "react-router-dom";
import { syncPending } from "../api/transactions";
import { RefreshContext } from "../hooks/useRefresh";
import { rememberWallet, restoreWallet, Wallet } from "../lib/wallet";
import Header from "./Header";
import Sidebar from "./Sidebar";
import WalletConnectModal from "./WalletConnectModal";

export interface OutletContext {
  wallet: Wallet | null;
  openWalletModal: () => void;
}

const Layout: FC = () => {
  const [wallet, setWalletState] = useState<Wallet | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((count) => count + 1), []);
  const refreshValue = useMemo(() => ({ version, refresh }), [version, refresh]);
  const {
    isOpen: isWalletModalOpen,
    onOpen: openWalletModal,
    onClose: closeWalletModal,
  } = useDisclosure();

  const setWallet = useCallback((nextWallet: Wallet | null) => {
    setWalletState(nextWallet);
    rememberWallet(!!nextWallet);
  }, []);

  useEffect(() => {
    restoreWallet().then((restored) => {
      // 확인하는 동안 방문자가 먼저 연결했다면 그대로 둔다.
      if (restored) setWalletState((current) => current ?? restored);
    });
    syncPending().then((isChanged) => isChanged && refresh());
  }, [refresh]);

  // 지갑에서 계정을 바꾸면 화면도 바꾼다. 연결하지 않은 상태에서는 따라가지 않는다.
  const isConnected = !!wallet;
  useEffect(() => {
    if (!isConnected) return;
    const onChange = ([address]: string[]) =>
      setWallet(address ? { address: address.toLowerCase() } : null);
    window.ethereum?.on?.("accountsChanged", onChange);
    return () => window.ethereum?.removeListener?.("accountsChanged", onChange);
  }, [isConnected, setWallet]);

  return (
    <RefreshContext.Provider value={refreshValue}>
      <Flex minH="100vh" flexDir="column" bgColor="backgroundColor">
        <Header
          wallet={wallet}
          setWallet={setWallet}
          openWalletModal={openWalletModal}
        />
        <Flex flexDir={{ base: "column", lg: "row" }} flex={1}>
          <Sidebar />
          <Box flex={1} minW={0}>
            <Outlet context={{ wallet, openWalletModal } satisfies OutletContext} />
          </Box>
        </Flex>
        <WalletConnectModal
          isOpen={isWalletModalOpen}
          onClose={closeWalletModal}
          onConnect={setWallet}
        />
      </Flex>
    </RefreshContext.Provider>
  );
};

export default Layout;
