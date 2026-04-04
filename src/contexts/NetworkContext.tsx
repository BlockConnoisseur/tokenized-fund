import React, { createContext, useContext, useState, useEffect } from 'react';
import { clusterApiUrl } from '@solana/web3.js';

export type Network = 'devnet' | 'mainnet-beta';

const HELIUS_API_KEY = import.meta.env.VITE_HELIUS_API_KEY as string | undefined;
const MAINNET_RPC_OVERRIDE = import.meta.env.VITE_MAINNET_RPC_URL as string | undefined;

function getHeliusRpcUrl(network: Network): string | null {
  if (!HELIUS_API_KEY) return null;
  return network === 'mainnet-beta'
    ? `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`
    : `https://beta.helius-rpc.com/?api-key=${HELIUS_API_KEY}`;
}

function sanitizeRpcOverride(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const isHelius = url.includes('helius-rpc.com');
  if (isHelius && !url.includes('api-key=')) return undefined;
  return url;
}

// Mainnet RPC - allow override, then Helius, then public endpoint
const FALLBACK_MAINNET_RPC = 'https://api.mainnet-beta.solana.com';

interface NetworkContextType {
  network: Network;
  setNetwork: (network: Network) => void;
  rpcEndpoint: string;
  heliusRpcUrl: string | null;
  isDevnet: boolean;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  // Default to mainnet (localStorage overrides on mount when set)
  const [network, setNetworkState] = useState<Network>('mainnet-beta');

  const heliusRpcUrl = getHeliusRpcUrl(network);
  const rpcOverride = sanitizeRpcOverride(MAINNET_RPC_OVERRIDE);

  // Get RPC endpoint based on network
  // IMPORTANT:
  // - rpcEndpoint is used for signing/sending transactions (blockhash, confirms, etc.)
  // - heliusRpcUrl is used for metadata (getAsset/getAssetBatch)
  // If the Helius key is missing/forbidden, we still must allow transactions to work.
  const rpcEndpoint = network === 'devnet'
    ? clusterApiUrl('devnet')
    : (rpcOverride || FALLBACK_MAINNET_RPC);

  const isDevnet = network === 'devnet';

  // Load network preference from localStorage on mount
  useEffect(() => {
    const savedNetwork = localStorage.getItem('solana-network') as Network | null;
    if (savedNetwork && (savedNetwork === 'devnet' || savedNetwork === 'mainnet-beta')) {
      setNetworkState(savedNetwork);
    }
  }, []);

  // Save network preference to localStorage when it changes
  const setNetwork = (newNetwork: Network) => {
    setNetworkState(newNetwork);
    localStorage.setItem('solana-network', newNetwork);
  };

  return (
    <NetworkContext.Provider value={{ network, setNetwork, rpcEndpoint, heliusRpcUrl, isDevnet }}>
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  const context = useContext(NetworkContext);
  if (context === undefined) {
    throw new Error('useNetwork must be used within a NetworkProvider');
  }
  return context;
}
