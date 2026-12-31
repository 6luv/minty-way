interface Window {
  ethereum?: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    request<T = any>(args: { method: string; params?: unknown[] }): Promise<T>;
    on?(event: "accountsChanged", listener: (accounts: string[]) => void): void;
    removeListener?(
      event: "accountsChanged",
      listener: (accounts: string[]) => void
    ): void;
  };
}
