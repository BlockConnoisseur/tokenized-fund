'use client'

import React, { createContext, useContext } from 'react'
import { clusterApiUrl } from '@solana/web3.js'

export type Network = 'mainnet-beta'

interface NetworkContextType {
	network: Network
	/** @deprecated Network is locked to mainnet-beta */
	setNetwork: (network: Network | 'devnet') => void
	rpcEndpoint: string
	isDevnet: false
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined)

export function NetworkProvider({ children }: { children: React.ReactNode }) {
	const network: Network = 'mainnet-beta'
	const rpcEndpoint = clusterApiUrl('mainnet-beta')

	const setNetwork = (_network: Network | 'devnet') => {
		// Mainnet-only — ignore switches
	}

	return (
		<NetworkContext.Provider
			value={{ network, setNetwork, rpcEndpoint, isDevnet: false }}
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
