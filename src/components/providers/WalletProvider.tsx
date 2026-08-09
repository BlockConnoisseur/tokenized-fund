import { useMemo, type FC, type ReactNode } from 'react'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import {
	CoinbaseWalletAdapter,
	LedgerWalletAdapter,
	PhantomWalletAdapter,
	SolflareWalletAdapter,
	TrustWalletAdapter,
} from '@solana/wallet-adapter-wallets'
import { useNetwork } from '../../contexts/NetworkContext'
import { WalletModalUIProvider } from '../../contexts/WalletModalContext'

export const WalletContextProvider: FC<{ children: ReactNode }> = ({
	children,
}) => {
	const { rpcEndpoint } = useNetwork()

	const wallets = useMemo(
		() => [
			new PhantomWalletAdapter(),
			new SolflareWalletAdapter(),
			new CoinbaseWalletAdapter(),
			new TrustWalletAdapter(),
			new LedgerWalletAdapter(),
		],
		[],
	)

	return (
		<ConnectionProvider endpoint={rpcEndpoint}>
			<WalletProvider wallets={wallets} autoConnect>
				<WalletModalUIProvider>{children}</WalletModalUIProvider>
			</WalletProvider>
		</ConnectionProvider>
	)
}
