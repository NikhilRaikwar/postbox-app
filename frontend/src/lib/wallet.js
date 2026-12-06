import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { BrowserProvider, Contract, namehash } from "ethers";

const SEPOLIA_CHAIN_ID_HEX = "0xaa36a7";
const ENS_REGISTRY = "0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e";
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const REGISTRY_ABI = ["function resolver(bytes32 node) view returns (address)"];
const RESOLVER_SETTEXT_ABI = ["function setText(bytes32 node, string key, string value)"];

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [address, setAddress] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [connecting, setConnecting] = useState(false);

  const hasMetaMask = typeof window !== "undefined" && !!window.ethereum;

  const refresh = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_accounts", []);
      if (accounts.length) {
        setAddress(accounts[0]);
        const net = await provider.getNetwork();
        setChainId(Number(net.chainId));
      } else {
        setAddress(null);
        setChainId(null);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    refresh();
    if (!window.ethereum) return;
    const onAccounts = (accs) => setAddress(accs.length ? accs[0] : null);
    const onChain = () => refresh();
    window.ethereum.on?.("accountsChanged", onAccounts);
    window.ethereum.on?.("chainChanged", onChain);
    return () => {
      window.ethereum.removeListener?.("accountsChanged", onAccounts);
      window.ethereum.removeListener?.("chainChanged", onChain);
    };
  }, [refresh]);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      throw new Error("MetaMask not detected. Install MetaMask to sign ENS updates on Sepolia.");
    }
    setConnecting(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      let net = await provider.getNetwork();
      if (Number(net.chainId) !== 11155111) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
          });
          net = await provider.getNetwork();
        } catch (err) {
          throw new Error("Please switch MetaMask to the Sepolia test network");
        }
      }
      setAddress(accounts[0]);
      setChainId(Number(net.chainId));
      return accounts[0];
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    // Browsers do not allow programmatic MetaMask disconnect; we clear local state only.
    setAddress(null);
    setChainId(null);
  }, []);

  const ensureSepolia = useCallback(async () => {
    if (!window.ethereum) throw new Error("MetaMask not detected");
    const provider = new BrowserProvider(window.ethereum);
    const net = await provider.getNetwork();
    if (Number(net.chainId) !== 11155111) {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      });
    }
    return provider;
  }, []);

  const writeTextRecord = useCallback(
    async ({ ensName, key, value, onTxHash }) => {
      const provider = await ensureSepolia();
      const signer = await provider.getSigner();
      const node = namehash(ensName.trim().toLowerCase());
      const registry = new Contract(ENS_REGISTRY, REGISTRY_ABI, provider);
      const resolverAddress = await registry.resolver(node);
      if (!resolverAddress || resolverAddress === ZERO_ADDRESS) {
        throw new Error("This ENS name has no resolver set on Sepolia");
      }
      const resolver = new Contract(resolverAddress, RESOLVER_SETTEXT_ABI, signer);
      const tx = await resolver.setText(node, key, value);
      onTxHash?.(tx.hash);
      const receipt = await tx.wait();
      return { txHash: tx.hash, blockNumber: receipt.blockNumber };
    },
    [ensureSepolia]
  );

  const value = useMemo(
    () => ({
      address,
      chainId,
      hasMetaMask,
      connecting,
      connect,
      disconnect,
      writeTextRecord,
      onSepolia: chainId === 11155111,
    }),
    [address, chainId, hasMetaMask, connecting, connect, disconnect, writeTextRecord]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  return useContext(WalletContext);
}
