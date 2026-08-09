import React, { createContext, useContext } from 'react'

export type Network = 'mainnet-beta'

const HELIUS_API_KEY = import.meta.env.VITE_HELIUS_API_KEY as string | undefined
const MAINNET_RPC_OVERRIDE = import.meta.env.VITE_MAINNET_RPC_URL as string | undefined

function getHeliusRpcUrl(): string | null {
	if (!HELIUS_API_KEY) return null
	return `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`
}

function sanitizeRpcOverride(url: string | undefined): string | undefined {
	if (!url) return undefined
	const isHelius = url.includes('helius-rpc.com')
	if (isHelius && !url.includes('api-key=')) return undefined
	return url
}

const FALLBACK_MAINNET_RPC = 'https://api.mainnet-beta.solana.com'

interface NetworkContextType {
	network: Network
	/** @deprecated Network is locked to mainnet-beta */
	setNetwork: (network: Network | 'devnet') => void
	rpcEndpoint: string
	heliusRpcUrl: string | null
	isDevnet: false
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined)

export function NetworkProvider({ children }: { children: React.ReactNode }) {
	const network: Network = 'mainnet-beta'
	const heliusRpcUrl = getHeliusRpcUrl()
	const rpcOverride = sanitizeRpcOverride(MAINNET_RPC_OVERRIDE)
	const rpcEndpoint = rpcOverride || FALLBACK_MAINNET_RPC

	const setNetwork = (_network: Network | 'devnet') => {
		// Mainnet-only — ignore switches
	}

	return (
		<NetworkContext.Provider
			value={{
				network,
				setNetwork,
				rpcEndpoint,
				heliusRpcUrl,
				isDevnet: false,
			}}
		>
			{children}
		</NetworkContext.Provider>
	)
}

export function useNetwork() {
	const context = useContext(NetworkContext)
	if (context === undefined) {
		throw new Error('useNetwork must be used within a NetworkProvider')
	}
	return context
}
